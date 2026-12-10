/**
 * سرویس ثبت سفارش — تمام محاسبات قیمت، تخفیف، موجودی و ارسال
 * در سمت سرور انجام می‌شود تا امکان دستکاری قیمت توسط کاربر وجود نداشته باشد.
 */
import prisma from '../db.js';
import env from '../config.js';
import { badRequest, notFound, conflict } from '../utils/errors.js';
import { generateOrderCode } from '../utils/orderCode.js';
import { sanitizeMultiline, sanitizeText } from '../utils/sanitize.js';
import { createPaymentRequest, isSandbox } from './zarinpal.js';

/** اعتبارسنجی و محاسبه کد تخفیف — مبلغ از سمت کاربر پذیرفته نمی‌شود */
export async function calculateCoupon(code, subtotal) {
  if (!code) return { discount: 0, coupon: null };
  const coupon = await prisma.coupon.findUnique({ where: { code: code.toUpperCase() } });
  if (!coupon || !coupon.isActive) throw badRequest('کد تخفیف معتبر نیست');
  if (coupon.expiresAt && coupon.expiresAt < new Date()) throw badRequest('کد تخفیف منقضی شده است');
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) throw badRequest('سقف استفاده از این کد تخفیف تمام شده است');
  if (subtotal < coupon.minOrder) {
    throw badRequest(
      `برای استفاده از این کد تخفیف باید سفارش حداقل ${coupon.minOrder.toLocaleString('fa-IR')} تومان باشد`
    );
  }
  let discount =
    coupon.type === 'PERCENT' ? Math.floor((subtotal * coupon.value) / 100) : coupon.value;
  discount = Math.min(discount, subtotal); // تخفیف بیش از مبلغ سفارش نباشد
  return { discount, coupon };
}

export function shippingFeeFor(subtotal) {
  if (subtotal <= 0) return 0;
  return subtotal >= env.FREE_SHIPPING_MIN ? 0 : env.SHIPPING_FEE;
}

/**
 * ثبت سفارش + ایجاد تراکنش پرداخت در یک تراکنش دیتابیس
 *
 * @param {object} params
 * @param {object} params.user کاربر جاری
 * @param {Array}  params.items [{productId, size, color, quantity}]
 * @param {string} params.couponCode
 * @param {object} params.address {recipient, mobile, province, city, postalCode, line} یا addressId
 * @param {string} params.note
 * @param {string} params.idempotencyKey کلید یکتا برای جلوگیری از ثبت تکراری
 */
export async function createOrder({ user, items, couponCode, address, addressId, note, idempotencyKey }) {
  if (!Array.isArray(items) || items.length === 0) throw badRequest('سبد خرید خالی است');
  if (items.length > 30) throw badRequest('تعداد اقلام سفارش بیش از حد مجاز است');

  // ── کلید تکراری: اگر سفارشی با همین کلید ثبت شده، همان برمی‌گردد ──
  if (idempotencyKey) {
    const existing = await prisma.order.findUnique({
      where: { idempotencyKey },
      include: { items: true },
    });
    if (existing) return { order: existing, duplicate: true };
  }

  // ── آدرس تحویل ──
  let addr = address;
  if (addressId) {
    const saved = await prisma.address.findFirst({ where: { id: addressId, userId: user.id } });
    if (!saved) throw notFound('آدرس انتخاب‌شده یافت نشد');
    addr = {
      recipient: saved.recipient,
      mobile: saved.mobile,
      province: saved.province,
      city: saved.city,
      postalCode: saved.postalCode,
      line: saved.line,
    };
  }
  if (!addr?.recipient || !addr?.mobile || !addr?.province || !addr?.city || !addr?.line) {
    throw badRequest('اطلاعات آدرس تحویل کامل نیست');
  }

  // ── خواندن محصولات از دیتابیس و محاسبه قیمت واقعی (نه قیمت ارسالی کاربر) ──
  const productIds = [...new Set(items.map((i) => i.productId))];
  const products = await prisma.product.findMany({
    where: { id: { in: productIds }, isActive: true },
  });
  const productMap = new Map(products.map((p) => [p.id, p]));

  const orderItems = [];
  for (const item of items) {
    const qty = Math.floor(Number(item.quantity));
    if (!Number.isFinite(qty) || qty < 1 || qty > 10) {
      throw badRequest('تعداد هر کالا باید بین ۱ تا ۱۰ باشد');
    }
    const product = productMap.get(item.productId);
    if (!product) throw notFound('یکی از محصولات سبد خرید موجود نیست');
    if (product.stock < qty) {
      throw conflict(`موجودی «${product.name}» کافی نیست (موجودی: ${product.stock})`);
    }
    // ── اعتبارسنجی سایز و رنگ ارسالی در برابر لیست واقعی محصول ──
    const size = sanitizeText(item.size).slice(0, 20);
    const color = sanitizeText(item.color).slice(0, 40);
    if (product.sizes?.length && size && !product.sizes.includes(size)) {
      throw badRequest(`سایز «${size}» برای «${product.name}» معتبر نیست`);
    }
    if (product.colors?.length && color && !product.colors.includes(color)) {
      throw badRequest(`رنگ «${color}» برای «${product.name}» معتبر نیست`);
    }
    const unitPrice = product.discountPrice ?? product.price;
    orderItems.push({
      productId: product.id,
      name: product.name,
      price: unitPrice,
      size,
      color,
      quantity: qty,
    });
  }

  const subtotal = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);

  // ── کد تخفیف ──
  const { discount, coupon } = await calculateCoupon(couponCode, subtotal);
  const shippingFee = shippingFeeFor(subtotal);
  const total = subtotal - discount + shippingFee;

  const orderCode = generateOrderCode();
  const noteClean = sanitizeMultiline(note).slice(0, 500);

  // ── ثبت اتمیک: کسر موجودی + سفارش + اقلام + تراکنش ──
  const order = await prisma.$transaction(async (tx) => {
    // کسر موجودی با شرط (سنکرون با سایر خریدها)
    for (const item of orderItems) {
      const updated = await tx.product.updateMany({
        where: { id: item.productId, stock: { gte: item.quantity } },
        data: { stock: { decrement: item.quantity } },
      });
      if (updated.count === 0) {
        const p = await tx.product.findUnique({ where: { id: item.productId } });
        throw conflict(`موجودی «${p?.name ?? 'محصول'}» کافی نیست`);
      }
    }

    if (coupon) {
      const c = await tx.coupon.updateMany({
        where: {
          id: coupon.id,
          OR: [{ maxUses: null }, { usedCount: { lt: coupon.maxUses } }],
        },
        data: { usedCount: { increment: 1 } },
      });
      if (c.count === 0) throw conflict('سقف استفاده از این کد تخفیف تمام شده است');
    }

    const created = await tx.order.create({
      data: {
        orderCode,
        userId: user.id,
        subtotal,
        discount,
        shippingFee,
        total,
        couponCode: coupon ? coupon.code : '',
        recipientName: sanitizeText(addr.recipient).slice(0, 100),
        mobile: sanitizeText(addr.mobile).slice(0, 20),
        province: sanitizeText(addr.province).slice(0, 60),
        city: sanitizeText(addr.city).slice(0, 60),
        postalCode: sanitizeText(addr.postalCode).slice(0, 20),
        addressLine: sanitizeMultiline(addr.line).slice(0, 400),
        note: noteClean,
        idempotencyKey: idempotencyKey || `${user.id}-${Date.now()}`,
        items: { create: orderItems },
      },
      include: { items: true },
    });

    await tx.payment.create({
      data: { orderId: created.id, amount: total, isSandbox: isSandbox() },
    });

    return created;
  });

  return { order, duplicate: false };
}

/**
 * ایجاد درخواست پرداخت برای یک سفارش و بازگرداندن آدرس انتقال
 * - sandbox: آدرس صفحه تست پرداخت خود فروشگاه
 * - live: آدرس درگاه زرین‌پال
 */
export async function initPayment(order) {
  if (order.status !== 'PENDING') {
    throw badRequest('این سفارش قبلاً پرداخت شده یا وضعیت آن تغییر کرده است');
  }

  if (isSandbox()) {
    return { mode: 'sandbox', url: `/payment/sandbox?code=${order.orderCode}` };
  }

  const payment = await prisma.payment.findUnique({ where: { orderId: order.id } });
  if (payment?.authority && payment.status === 'PENDING') {
    // درخواست قبلاً ایجاد شده — همان آدرس برگردد
    return { mode: 'live', url: `https://payment.zarinpal.com/Authority/Start/${payment.authority}` };
  }

  const { authority, url } = await createPaymentRequest(
    order.total,
    `سفارش ${order.orderCode} از فروشگاه رها استور`
  );

  await prisma.payment.update({
    where: { orderId: order.id },
    data: { authority, isSandbox: false },
  });

  return { mode: 'live', url };
}
