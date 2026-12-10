import DOMPurify from 'isomorphic-dompurify';

/**
 * پاک‌سازی متن‌های ورودی کاربر با DOMPurify (ضد XSS)
 * تگ‌های HTML حذف می‌شوند و فقط متن امن باقی می‌ماند.
 */
export function sanitizeText(input) {
  if (typeof input !== 'string') return '';
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
    .replace(/\s+/g, ' ')
    .trim();
}

/** پاک‌سازی متن چندخطی (حفظ خط جدید) */
export function sanitizeMultiline(input) {
  if (typeof input !== 'string') return '';
  return DOMPurify.sanitize(input, { ALLOWED_TAGS: [], ALLOWED_ATTR: [] })
    .replace(/\r/g, '')
    .trim();
}
