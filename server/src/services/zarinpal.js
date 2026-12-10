/**
 * سرویس درگاه پرداخت زرین‌پال
 *
 * دو حالت:
 *  - sandbox : حالت آزمایشی؛ بدون تماس با درگاه واقعی (پیش‌فرض تا تنظیم کلید پذیرنده)
 *  - live    : پرداخت واقعی با زرین‌پال (نیازمند ZARINPAL_MERCHANT_ID)
 *
 * تمام محاسبات مبلغ در سمت سرور و از دیتابیس انجام می‌شود؛ مبلغ هرگز
 * از سمت کاربر پذیرفته نمی‌شود.
 */
import env from '../config.js';
import { AppError } from '../utils/errors.js';

const ZARINPAL_BASE = 'https://payment.zarinpal.com/api/v4/payment';
const SANDBOX_BASE = 'https://sandbox.zarinpal.com/pg/v4/payment';

function baseUrl() {
  return env.PAYMENT_MODE === 'live' ? ZARINPAL_BASE : SANDBOX_BASE;
}

/**
 * ایجاد درخواست پرداخت و دریافت آدرس انتقال کاربر به درگاه
 * @param {number} amount مبلغ به تومان
 * @param {string} description توضیح سفارش
 * @returns {Promise<{authority: string, url: string}>}
 */
export async function createPaymentRequest(amount, description) {
  const merchantId = env.ZARINPAL_MERCHANT_ID;
  if (!merchantId) {
    throw new AppError('کلید پذیرنده زرین‌پال تنظیم نشده است؛ لطفاً با مدیر فروشگاه تماس بگیرید', 500, 'PAYMENT_NOT_CONFIGURED');
  }

  const res = await fetch(`${baseUrl()}/request.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      merchant_id: merchantId,
      amount: amount * 10, // زرین‌پال مبلغ را به ریال می‌خواهد؛ قیمت‌ها تومان است
      callback_url: env.PAYMENT_CALLBACK_URL,
      description,
      currency: 'IRT',
    }),
  });

  const data = await res.json().catch(() => null);
  const authority = data?.data?.authority;
  const code = data?.data?.code ?? data?.code;

  if (!authority || (code !== 100 && code !== 101)) {
    console.error('خطای زرین‌پال (request):', JSON.stringify(data));
    throw new AppError('ارتباط با درگاه پرداخت برقرار نشد؛ لطفاً دوباره تلاش کنید', 502, 'GATEWAY_ERROR');
  }

  return { authority, url: `${baseUrl().replace('/api/v4/payment', '')}/Authority/Start/${authority}` };
}

/**
 * تأیید تراکنش نزد زرین‌پال (فقط سمت سرور)
 * @returns {Promise<{success: boolean, refId?: string, code: number}>}
 */
export async function verifyPayment(authority, amountToman) {
  const merchantId = env.ZARINPAL_MERCHANT_ID;
  if (!merchantId) {
    throw new AppError('کلید پذیرنده زرین‌پال تنظیم نشده است', 500, 'PAYMENT_NOT_CONFIGURED');
  }

  const res = await fetch(`${baseUrl()}/verify.json`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      merchant_id: merchantId,
      amount: amountToman * 10,
      authority,
    }),
  });

  const data = await res.json().catch(() => null);
  const code = data?.data?.code ?? data?.code;

  // 100: تأیید موفق | 101: قبلاً تأیید شده (idempotent)
  if (code === 100 || code === 101) {
    return { success: true, refId: String(data?.data?.ref_id ?? ''), code };
  }
  console.warn('تراکنش زرین‌پال تأیید نشد:', JSON.stringify(data));
  return { success: false, code: code ?? -1 };
}

export const isSandbox = () => env.PAYMENT_MODE === 'sandbox';
