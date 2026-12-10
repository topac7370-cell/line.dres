import DOMPurify from 'dompurify';

/**
 * پاک‌سازی محتوای ورودی کاربر با DOMPurify (ضد XSS)
 * قبل از نمایش متن‌های کاربری (نظرات، پیام‌ها و ...) استفاده می‌شود.
 */
export function sanitize(text) {
  if (!text) return '';
  return DOMPurify.sanitize(String(text), { ALLOWED_TAGS: [], ALLOWED_ATTR: [] });
}

/** نمایش امن متن چندخطی */
export function safeText(text) {
  return sanitize(text);
}
