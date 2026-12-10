/**
 * نهایی‌سازی پرداخت — وضعیت سفارش، تراکنش، موجودی انبار و کد تخفیف
 * (نقطه واحد برای هر دو حالت sandbox و live)
 */
import prisma from '../db.js';
import { notFound, badRequest } from '../utils/errors.js';
import { verifyPayment, isSandbox } from './zarinpal.js';

/** بازگرداندن موجودی و سهم کد تخفیف هنگام شکست/لغو سفارش */
async function rollbackStockAndCoupon(tx, order) {
  for (const item of order.items) {
    await tx.product.update({
      where: { id: item.productId },
      data: { stock: { increment: item.quantity } },
    });
  }
  if (order.couponCode) {
    await tx.coupon.updateMany({
      where: { code: order.couponCode, usedCount: { gt: 0 } },
      data: { usedCount: { decrement: 1 } },
    });
  }
}

/**
 * ثبت موفقیت پرداخت: تراکنش SUCCESS + سفارش PAID + افزایش شمار فروش
 */
export async function finalizeSuccess(order, refId) {
  const updated = await prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { orderId: order.id } });
    if (payment && payment.status === 'SUCCESS') return order; // idempotent

    await tx.payment.update({
      where: { orderId: order.id },
      data: { status: 'SUCCESS', refId: refId || null },
    });

    const paid = await tx.order.update({
      where: { id: order.id },
      data: { status: 'PAID', paidAt: new Date() },
      include: { items: true },
    });

    // افزایش شمارنده فروش (برای پرفروش‌ترین‌ها)
    for (const item of paid.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { soldCount: { increment: item.quantity } },
      });
    }
    return paid;
  });
  return updated;
}

/** ثبت ناموفقی پرداخت: تراکنش FAILED + سفارش FAILED + بازگرداندن موجودی */
export async function finalizeFailure(order) {
  return prisma.$transaction(async (tx) => {
    const payment = await tx.payment.findUnique({ where: { orderId: order.id } });
    if (payment && payment.status === 'SUCCESS') return order; // قبلاً پرداخت شده

    await tx.payment.update({
      where: { orderId: order.id },
      data: { status: 'FAILED' },
    });

    const failed = await tx.order.update({
      where: { id: order.id },
      data: { status: 'FAILED' },
      include: { items: true },
    });

    await rollbackStockAndCoupon(tx, failed);
    return failed;
  });
}

/** لغو سفارش توسط کاربر/مدیر (فقط قبل از ارسال) + بازگرداندن موجودی */
export async function cancelOrder(order) {
  if (!['PENDING', 'PAID'].includes(order.status)) {
    throw badRequest('این سفارش قابل لغو نیست');
  }
  return prisma.$transaction(async (tx) => {
    const updated = await tx.order.update({
      where: { id: order.id },
      data: { status: 'CANCELLED' },
      include: { items: true },
    });
    const payment = await tx.payment.findUnique({ where: { orderId: order.id } });
    if (payment && payment.status === 'PENDING') {
      await tx.payment.update({ where: { orderId: order.id }, data: { status: 'FAILED' } });
    }
    await rollbackStockAndCoupon(tx, updated);
    return updated;
  });
}

/**
 * تأیید تراکنش حالت آزمایشی (sandbox)
 * کاربر روی دکمه «پرداخت موفق/ناموفق تست» می‌زند و سرور وضعیت را نهایی می‌کند.
 */
export async function verifySandbox(order, success) {
  if (order.status !== 'PENDING') throw badRequest('این سفارش قبلاً نهایی شده است');
  if (success) {
    const refId = String(Date.now()).slice(0, 12);
    return finalizeSuccess(order, refId);
  }
  return finalizeFailure(order);
}

/**
 * تأیید تراکنش واقعی زرین‌پال — فقط سمت سرور
 * مبلغ از دیتابیس خوانده می‌شود، نه از درخواست کاربر.
 */
export async function verifyLive(authority) {
  if (!authority) throw badRequest('شناسه تراکنش ارسال نشده است');
  const payment = await prisma.payment.findUnique({
    where: { authority },
    include: { order: { include: { items: true } } },
  });
  if (!payment) throw notFound('تراکنش یافت نشد');
  if (payment.status === 'SUCCESS') return payment.order; // قبلاً تأیید شده

  const result = await verifyPayment(authority, payment.amount);
  if (result.success) {
    return finalizeSuccess(payment.order, result.refId);
  }
  return finalizeFailure(payment.order);
}

export { isSandbox };
