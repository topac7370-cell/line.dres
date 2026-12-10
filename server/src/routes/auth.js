import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { validate } from '../middleware/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimit.js';
import { hashPassword, verifyPassword } from '../utils/password.js';
import { signToken, COOKIE_NAME, cookieOptions } from '../utils/jwt.js';
import { badRequest, unauthorized } from '../utils/errors.js';
import { sanitizeText } from '../utils/sanitize.js';

const router = Router();

const MOBILE_RE = /^09\d{9}$/;

const registerSchema = z.object({
  name: z.string().trim().min(2, 'نام باید حداقل ۲ حرف باشد').max(60, 'نام بیش از حد طولانی است'),
  mobile: z
    .string()
    .trim()
    .regex(MOBILE_RE, 'شماره موبایل معتبر نیست (مثال: 09121234567)'),
  password: z
    .string()
    .min(8, 'رمز عبور حداقل ۸ کاراکتر باشد')
    .max(72, 'رمز عبور بیش از حد طولانی است')
    .regex(/[A-Za-z]/, 'رمز عبور باید حداقل یک حرف انگلیسی داشته باشد')
    .regex(/\d/, 'رمز عبور باید حداقل یک رقم داشته باشد'),
});

const loginSchema = z.object({
  mobile: z.string().trim().regex(MOBILE_RE, 'شماره موبایل معتبر نیست'),
  password: z.string().min(1, 'رمز عبور را وارد کنید'),
});

const publicUser = (u) => ({
  id: u.id,
  name: u.name,
  mobile: u.mobile,
  email: u.email,
  role: u.role,
  createdAt: u.createdAt,
});

/** ثبت‌نام با شماره موبایل */
router.post('/register', authLimiter, validate(registerSchema), async (req, res, next) => {
  try {
    const { name, mobile, password } = req.valid;
    const exists = await prisma.user.findUnique({ where: { mobile } });
    if (exists) throw badRequest('کاربری با این شماره موبایل قبلاً ثبت‌نام کرده است');

    const user = await prisma.user.create({
      data: {
        name: sanitizeText(name),
        mobile,
        passwordHash: await hashPassword(password),
        role: 'CUSTOMER',
      },
    });

    res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
    res.status(201).json({ user: publicUser(user), message: 'ثبت‌نام با موفقیت انجام شد' });
  } catch (err) {
    next(err);
  }
});

/** ورود امن با شماره موبایل و رمز عبور */
router.post('/login', authLimiter, validate(loginSchema), async (req, res, next) => {
  try {
    const { mobile, password } = req.valid;
    const user = await prisma.user.findUnique({ where: { mobile } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw unauthorized('شماره موبایل یا رمز عبور اشتباه است');
    }
    if (!user.isActive) throw unauthorized('حساب کاربری شما غیرفعال شده است');

    res.cookie(COOKIE_NAME, signToken(user), cookieOptions());
    res.json({ user: publicUser(user), message: 'خوش آمدید' });
  } catch (err) {
    next(err);
  }
});

/** خروج امن */
router.post('/logout', (req, res) => {
  res.clearCookie(COOKIE_NAME, { ...cookieOptions(), maxAge: 0 });
  res.json({ message: 'با موفقیت خارج شدید' });
});

/** اطلاعات کاربر جاری */
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

export default router;
