import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound, forbidden } from '../utils/errors.js';
import { createOrder, initPayment } from '../services/checkout.js';
import { cancelOrder } from '../services/payment.js';

const router = Router();

const itemSchema = z.object({
  productId: z.string().min(1),
  size: z.string().max(20).optional().default(''),
  color: z.string().max(40).optional().default(''),
  quantity: z.coerce.number().int().min(1).max(10),
});

const addressSchema = z.object({
  recipient: z.string().trim().min(2, 'نام گیرنده را وارد کنید').max(100),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'شماره موبایل گیرنده معتبر نیست'),
  province: z.string().trim().min(2, 'استان را وارد کنید').max(60),
  city: z.string().trim().min(2, 'شهر را وارد کنید').max(60),
  postalCode: z.string().trim().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد'),
  line: z.string().trim().min(10, 'نشانی کامل را وارد کنید').max(400),
});

const createOrderSchema = z.object({
  items: z.array(itemSchema).min(1, 'سبد خرید خالی است').max(30),
  couponCode: z.string().trim().max(40).optional().default(''),
  addressId: z.string().max(60).optional(),
  address: addressSchema.optional(),
  note: z.string().max(500).optional().default(''),
  idempotencyKey: z.string().min(8).max(80).optional(),
});

/** ثبت سفارش + آماده‌سازی پرداخت */
router.post('/', requireAuth, validate(createOrderSchema), async (req, res, next) => {
  try {
    const v = req.valid;
    const { order, duplicate } = await createOrder({
      user: req.user,
      items: v.items,
      couponCode: v.couponCode,
      address: v.address,
      addressId: v.addressId,
      note: v.note,
      idempotencyKey: v.idempotencyKey,
    });

    // ایجاد درخواست پرداخت (sandbox یا زرین‌پال)
    let payment = null;
    let paymentError = null;
    try {
      payment = await initPayment(order);
    } catch (err) {
      paymentError = err.message;
    }

    res.status(duplicate ? 200 : 201).json({
      orderCode: order.orderCode,
      total: order.total,
      status: order.status,
      payment,
      paymentError,
      duplicate,
      message: duplicate ? 'سفارش قبلاً ثبت شده بود' : 'سفارش با موفقیت ثبت شد',
    });
  } catch (err) {
    next(err);
  }
});

/** لیست سفارش‌های کاربر جاری */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: {
        items: { select: { name: true, quantity: true, price: true } },
        _count: { select: { items: true } },
        payment: { select: { status: true, refId: true, isSandbox: true } },
      },
    });
    res.json({
      items: orders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        total: o.total,
        itemCount: o._count.items,
        itemsSummary: o.items.map((i) => `${i.name} ×${i.quantity}`),
        isSample: o.isSample,
        createdAt: o.createdAt,
        payment: o.payment,
      })),
    });
  } catch (err) {
    next(err);
  }
});

/** جزئیات سفارش (مالک یا مدیر) */
router.get('/:code', optionalAuth, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { orderCode: req.params.code },
      include: {
        items: true,
        payment: true,
        user: { select: { name: true, mobile: true } },
      },
    });
    if (!order) throw notFound('سفارش یافت نشد');
    if (!req.user || (order.userId !== req.user.id && req.user.role !== 'ADMIN')) {
      throw forbidden('دسترسی به این سفارش مجاز نیست');
    }
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

/** لغو سفارش توسط کاربر (فقط قبل از ارسال) */
router.post('/:code/cancel', requireAuth, async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { orderCode: req.params.code },
      include: { items: true },
    });
    if (!order) throw notFound('سفارش یافت نشد');
    if (order.userId !== req.user.id) throw forbidden('این سفارش متعلق به شما نیست');

    await cancelOrder(order);
    res.json({ message: 'سفارش لغو شد و موجودی به انبار بازگشت' });
  } catch (err) {
    next(err);
  }
});

export default router;
