/** قالب‌بندی اعداد و متون فارسی */

/** قیمت به تومان با جداکننده هزارگان */
export function formatPrice(value) {
  const n = Number(value || 0);
  return n.toLocaleString('fa-IR');
}

/** درصد تخفیف بین قیمت اصلی و تخفیف‌خورده */
export function discountPercent(price, discountPrice) {
  if (!discountPrice || discountPrice >= price) return 0;
  return Math.round(((price - discountPrice) / price) * 100);
}

/** قیمت مؤثر (تخفیف‌خورده در صورت وجود) */
export function finalPrice(product) {
  return product.discountPrice ?? product.price;
}

/** تاریخ فارسی */
export function formatDate(input, withTime = false) {
  const d = new Date(input);
  if (Number.isNaN(d.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat('fa-IR', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      ...(withTime ? { hour: '2-digit', minute: '2-digit' } : {}),
    }).format(d);
  } catch {
    return d.toLocaleDateString('fa-IR');
  }
}

/** برچسب وضعیت سفارش به فارسی */
export const ORDER_STATUS = {
  PENDING: 'در انتظار پرداخت',
  PAID: 'پرداخت شده',
  PROCESSING: 'در حال آماده‌سازی',
  SHIPPED: 'ارسال شده',
  DELIVERED: 'تحویل داده شده',
  CANCELLED: 'لغو شده',
  FAILED: 'پرداخت ناموفق',
};

export const ORDER_STATUS_FLOW = ['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'];

/** طول متن برای نمایش خلاصه */
export function truncate(text, len = 90) {
  if (!text) return '';
  return text.length > len ? `${text.slice(0, len)}…` : text;
}

/** نام اول کاربر برای آواتار */
export function initial(name) {
  return (name || 'م').trim().charAt(0);
}
