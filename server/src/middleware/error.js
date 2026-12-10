import { AppError } from '../utils/errors.js';

/** پاسخ خطا با ساختار یکسان */
export function notFoundHandler(_req, res) {
  res.status(404).json({ message: 'آدرس API معتبر نیست' });
}

/** مدیریت‌کننده خطای سراسری */
export function errorHandler(err, _req, res, _next) {
  // خطای Prisma: یکتایی (unique constraint)
  if (err?.code === 'P2002') {
    return res.status(409).json({ message: 'این مقدار قبلاً ثبت شده است' });
  }
  // خطای Prisma: یافت نشدن رکورد
  if (err?.code === 'P2025') {
    return res.status(404).json({ message: 'مورد درخواستی یافت نشد' });
  }
  // خطاهای برنامه‌ای
  if (err instanceof AppError) {
    return res.status(err.status).json({ message: err.message, code: err.code });
  }
  // خطای زود (zod)
  if (err?.name === 'ZodError' || err?.issues?.length) {
    const first = err.issues?.[0];
    const msg = first ? `${first.path?.join('.') || 'ورودی'}: ${first.message}` : 'ورودی نامعتبر است';
    return res.status(400).json({ message: msg, code: 'VALIDATION' });
  }
  // خطای JSON نامعتبر
  if (err?.type === 'entity.parse.failed') {
    return res.status(400).json({ message: 'JSON نامعتبر ارسال شده است' });
  }

  console.error('💥 خطای سرور:', err);
  res.status(500).json({ message: 'خطای داخلی سرور؛ لطفاً دوباره تلاش کنید' });
}
