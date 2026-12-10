import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { validate } from '../middleware/validate.js';
import { sanitizeText, sanitizeMultiline } from '../utils/sanitize.js';

const router = Router();

const contactSchema = z.object({
  name: z.string().trim().min(2, 'نام را وارد کنید').max(60),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'شماره موبایل معتبر نیست'),
  email: z.string().trim().email('ایمیل معتبر نیست').optional().or(z.literal('')),
  subject: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(10, 'متن پیام حداقل ۱۰ حرف باشد').max(2000),
});

/** دریافت پیام فرم تماس با ما */
router.post('/', validate(contactSchema), async (req, res, next) => {
  try {
    const v = req.valid;
    await prisma.contactMessage.create({
      data: {
        name: sanitizeText(v.name),
        mobile: v.mobile,
        email: sanitizeText(v.email || ''),
        subject: sanitizeText(v.subject || ''),
        message: sanitizeMultiline(v.message),
      },
    });
    res.status(201).json({ message: 'پیام شما ثبت شد؛ به‌زودی با شما تماس می‌گیریم' });
  } catch (err) {
    next(err);
  }
});

export default router;
