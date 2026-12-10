import { badRequest } from '../utils/errors.js';

/**
 * اعتبارسنجی ورودی با Zod — در صورت خطا، خطای 400 برمی‌گرداند
 * استفاده: router.post('/', validate(schema), handler)
 */
export function validate(schema) {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body ?? {});
    if (!result.success) {
      const first = result.error.issues?.[0];
      const msg = first
        ? `${first.path?.join('.') || 'ورودی'}: ${first.message}`
        : 'ورودی نامعتبر است';
      return next(badRequest(msg, 'VALIDATION'));
    }
    req.valid = result.data;
    next();
  };
}

/** تمیز کردن رشته ورودی (trim) */
export const str = (v) => (typeof v === 'string' ? v.trim() : v);
