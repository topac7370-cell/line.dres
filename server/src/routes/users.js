import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { badRequest, unauthorized } from '../utils/errors.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { sanitizeText } from '../utils/sanitize.js';

const router = Router();

/** اطلاعات پروفایل کاربر */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(60),
  email: z.string().trim().email('ایمیل معتبر نیست').optional().nullable(),
});

/** به‌روزرسانی اطلاعات حساب */
router.put('/me', requireAuth, validate(profileSchema), async (req, res, next) => {
  try {
    const { name, email } = req.valid;
    const user = await prisma.user.update({
      where: { id: req.user.id },
      data: { name: sanitizeText(name), email: email || null },
      select: { id: true, name: true, mobile: true, email: true, role: true },
    });
    res.json({ user, message: 'اطلاعات حساب به‌روزرسانی شد' });
  } catch (err) {
    if (err?.code === 'P2002') return next(badRequest('این ایمیل قبلاً ثبت شده است'));
    next(err);
  }
});

const passwordSchema = z.object({
  currentPassword: z.string().min(1, 'رمز فعلی را وارد کنید'),
  newPassword: z
    .string()
    .min(8, 'رمز جدید حداقل ۸ کاراکتر باشد')
    .max(72)
    .regex(/[A-Za-z]/, 'رمز جدید باید حداقل یک حرف انگلیسی داشته باشد')
    .regex(/\d/, 'رمز جدید باید حداقل یک رقم داشته باشد'),
});

/** تغییر رمز عبور */
router.post('/me/password', requireAuth, validate(passwordSchema), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user.id } });
    if (!(await verifyPassword(req.valid.currentPassword, user.passwordHash))) {
      throw unauthorized('رمز عبور فعلی اشتباه است');
    }
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hashPassword(req.valid.newPassword) },
    });
    res.json({ message: 'رمز عبور با موفقیت تغییر کرد' });
  } catch (err) {
    next(err);
  }
});

export default router;
