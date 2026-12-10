import { rateLimit } from 'express-rate-limit';

/** محدودیت نرخ عمومی */
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 600,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تعداد درخواست‌ها بیش از حد مجاز است؛ کمی صبر کنید' },
});

/** محدودیت سخت‌گیرانه برای ورود/ثبت‌نام (ضد brute-force) */
export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تلاش برای ورود بیش از حد مجاز است؛ ۱۵ دقیقه دیگر دوباره امتحان کنید' },
});

/** محدودیت برای عملیات پرداخت */
export const paymentLimiter = rateLimit({
  windowMs: 5 * 60 * 1000,
  limit: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'تعداد درخواست‌های پرداخت بیش از حد مجاز است' },
});
