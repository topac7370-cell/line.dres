import crypto from 'node:crypto';

/**
 * تولید کد پیگیری یکتای سفارش
 * فرمت: RA + تاریخ شمسی‌شده میلادی (yymmdd) + ۴ رقم تصادفی
 * نمونه: RA2612104837
 */
export function generateOrderCode() {
  const d = new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const rand = crypto.randomInt(1000, 9999);
  return `RA${yy}${mm}${dd}${rand}`;
}

/** کلید یکتا برای جلوگیری از ثبت سفارش تکراری */
export function generateIdempotencyKey() {
  return crypto.randomUUID();
}
