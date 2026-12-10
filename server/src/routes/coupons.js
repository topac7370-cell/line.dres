import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { validate } from '../middleware/validate.js';
import { calculateCoupon } from '../services/checkout.js';

const router = Router();

const validateSchema = z.object({
  code: z.string().trim().min(1, 'کد تخفیف را وارد کنید').max(40),
  subtotal: z.coerce.number().min(0),
});

/** بررسی کد تخفیف قبل از پرداخت (قیمت نهایی همچنان در سرور محاسبه می‌شود) */
router.post('/validate', validate(validateSchema), async (req, res, next) => {
  try {
    const { code, subtotal } = req.valid;
    const { discount, coupon } = await calculateCoupon(code, subtotal);
    res.json({
      valid: true,
      discount,
      coupon: {
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        minOrder: coupon.minOrder,
      },
      message:
        coupon.type === 'PERCENT'
          ? `کد تخفیف ${coupon.value}٪ اعمال شد`
          : `کد تخفیف ${coupon.value.toLocaleString('fa-IR')} تومان اعمال شد`,
    });
  } catch (err) {
    // پیام خطای اعتبارسنجی را مستقیم برگردان
    res.status(400).json({ valid: false, discount: 0, message: err.message || 'کد تخفیف معتبر نیست' });
  }
});

export default router;
