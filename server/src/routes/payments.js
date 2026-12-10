import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { paymentLimiter } from '../middleware/rateLimit.js';
import { notFound, forbidden, badRequest } from '../utils/errors.js';
import { initPayment } from '../services/checkout.js';
import { verifySandbox, verifyLive } from '../services/payment.js';
import env from '../config.js';

const router = Router();

/** دریافت سفارش با کد پیگیری و بررسی مالکیت */
async function getOwnedOrder(code, user) {
  const order = await prisma.order.findUnique({
    where: { orderCode: code },
    include: { items: true, payment: true },
  });
  if (!order) throw notFound('سفارش یافت نشد');
  if (!user || (order.userId !== user.id && user.role !== 'ADMIN')) {
    throw forbidden('دسترسی به این سفارش مجاز نیست');
  }
  return order;
}

/**
 * شروع پرداخت یک سفارش
 * - sandbox → آدرس صفحه تست پرداخت فروشگاه
 * - live    → آدرس درگاه زرین‌پال
 */
router.post('/:code/init', requireAuth, paymentLimiter, async (req, res, next) => {
  try {
    const order = await getOwnedOrder(req.params.code, req.user);
    const payment = await initPayment(order);
    res.json(payment);
  } catch (err) {
    next(err);
  }
});

const sandboxSchema = z.object({
  code: z.string().trim().min(4),
  success: z.boolean(),
});

/**
 * حالت آزمایشی: نتیجه پرداخت تستی را ثبت می‌کند
 * (فقط زمانی فعال است که PAYMENT_MODE=sandbox)
 */
router.post('/sandbox/verify', requireAuth, paymentLimiter, validate(sandboxSchema), async (req, res, next) => {
  try {
    if (env.PAYMENT_MODE !== 'sandbox') {
      throw badRequest('حالت پرداخت آزمایشی غیرفعال است');
    }
    const { code, success } = req.valid;
    const order = await getOwnedOrder(code, req.user);
    await verifySandbox(order, success);

    const fresh = await getOwnedOrder(code, req.user);
    res.json({
      status: success ? 'success' : 'failed',
      orderCode: fresh.orderCode,
      orderStatus: fresh.status,
      refId: fresh.payment?.refId ?? null,
      message: success ? 'پرداخت با موفقیت انجام شد' : 'پرداخت ناموفق بود',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * بازگشت از درگاه زرین‌پال (callback) — فقط حالت live
 * تأیید تراکنش حتماً در سمت سرور انجام می‌شود.
 */
router.get('/callback', optionalAuth, async (req, res, next) => {
  try {
    const authority = req.query.Authority || req.query.authority;
    const status = String(req.query.Status || req.query.status || '').toUpperCase();

    if (!authority) {
      return res.redirect(`${env.CLIENT_URL}/payment/result?status=failed`);
    }

    const payment = await prisma.payment.findUnique({
      where: { authority: String(authority) },
      include: { order: true },
    });
    if (!payment) return res.redirect(`${env.CLIENT_URL}/payment/result?status=failed`);

    let finalStatus = 'failed';
    if (status === 'OK') {
      const order = await verifyLive(String(authority));
      finalStatus = order.status === 'PAID' ? 'success' : 'failed';
      return res.redirect(`${env.CLIENT_URL}/payment/result?code=${order.orderCode}&status=${finalStatus}`);
    }
    // کاربر درگاه را لغو کرده
    const { finalizeFailure } = await import('../services/payment.js');
    await finalizeFailure(payment.order);
    return res.redirect(`${env.CLIENT_URL}/payment/result?code=${payment.order.orderCode}&status=failed`);
  } catch (err) {
    console.error('خطای callback پرداخت:', err);
    res.redirect(`${env.CLIENT_URL}/payment/result?status=failed`);
  }
});

/**
 * وضعیت پرداخت/سفارش — برای صفحه نتیجه پرداخت
 */
router.get('/:code/status', optionalAuth, async (req, res, next) => {
  try {
    const order = await getOwnedOrder(req.params.code, req.user);
    res.json({
      orderCode: order.orderCode,
      orderStatus: order.status,
      paymentStatus: order.payment?.status ?? null,
      refId: order.payment?.refId ?? null,
      isSandbox: order.payment?.isSandbox ?? true,
      total: order.total,
      mode: env.PAYMENT_MODE,
    });
  } catch (err) {
    next(err);
  }
});

export default router;
