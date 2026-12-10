/**
 * پیکربندی مرکزی سرور — خواندن و اعتبارسنجی متغیرهای محیطی
 */
import 'dotenv/config';

function required(name, fallback = undefined) {
  const value = process.env[name] ?? fallback;
  if (value === undefined || value === '') {
    if (name === 'JWT_SECRET' || name === 'DATABASE_URL') {
      console.error(`❌ متغیر محیطی ${name} تنظیم نشده است. فایل .env را بسازید (.env.example).`);
      process.exit(1);
    }
    return fallback;
  }
  return value;
}

const env = {
  DATABASE_URL: required('DATABASE_URL'),
  PORT: Number(process.env.PORT || 4000),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',
  JWT_SECRET: required('JWT_SECRET'),
  JWT_EXPIRES_IN: Number(process.env.JWT_EXPIRES_IN || 604800), // ۷ روز
  NODE_ENV: process.env.NODE_ENV || 'development',

  // پرداخت
  PAYMENT_MODE: process.env.PAYMENT_MODE === 'live' ? 'live' : 'sandbox',
  ZARINPAL_MERCHANT_ID: process.env.ZARINPAL_MERCHANT_ID || '',
  PAYMENT_CALLBACK_URL: process.env.PAYMENT_CALLBACK_URL || 'http://localhost:4000/api/payments/callback',

  // ارسال
  SHIPPING_FEE: Number(process.env.SHIPPING_FEE ?? 59000),
  FREE_SHIPPING_MIN: Number(process.env.FREE_SHIPPING_MIN ?? 2500000),
};

if (env.PAYMENT_MODE === 'live' && !env.ZARINPAL_MERCHANT_ID) {
  console.warn('⚠️  PAYMENT_MODE=live است اما ZARINPAL_MERCHANT_ID خالی است؛ پرداخت واقعی کار نخواهد کرد.');
}

export default env;
