import { verifyToken, COOKIE_NAME } from '../utils/jwt.js';
import { unauthorized, forbidden } from '../utils/errors.js';
import prisma from '../db.js';

/** استخراج کاربر از کوکی توکن (در صورت نبود، بدون خطا null) */
async function getUserFromRequest(req) {
  const token = req.cookies?.[COOKIE_NAME];
  if (!token) return null;
  const payload = verifyToken(token);
  if (!payload?.sub) return null;
  const user = await prisma.user.findUnique({
    where: { id: payload.sub },
    select: { id: true, name: true, mobile: true, email: true, role: true, isActive: true, createdAt: true },
  });
  if (!user || !user.isActive) return null;
  return user;
}

/** میان‌افزار: الزام ورود به حساب کاربری */
export async function requireAuth(req, _res, next) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return next(unauthorized());
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** میان‌افزار: الزام ورود + نقش مدیر */
export async function requireAdmin(req, _res, next) {
  try {
    const user = await getUserFromRequest(req);
    if (!user) return next(unauthorized());
    if (user.role !== 'ADMIN') return next(forbidden('فقط مدیر فروشگاه به این بخش دسترسی دارد'));
    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

/** ورود اختیاری — کاربر را در صورت وجود روی req.user می‌گذارد */
export async function optionalAuth(req, _res, next) {
  try {
    req.user = await getUserFromRequest(req);
    next();
  } catch {
    req.user = null;
    next();
  }
}
