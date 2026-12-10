import jwt from 'jsonwebtoken';
import env from '../config.js';

const COOKIE_NAME = 'raha_token';

/** ساخت توکن JWT امن برای کاربر */
export function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role, name: user.name }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/** اعتبارسنجی توکن — در صورت نامعتبر بودن null برمی‌گرداند */
export function verifyToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    return null;
  }
}

/** تنظیمات کوکی امن برای توکن */
export function cookieOptions() {
  return {
    httpOnly: true, // جلوگیری از دسترسی جاوااسکریپت (محافظت XSS)
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    maxAge: env.JWT_EXPIRES_IN * 1000,
    path: '/',
  };
}

export { COOKIE_NAME };
