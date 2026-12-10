import bcrypt from 'bcryptjs';

/** هش کردن رمز عبور */
export function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

/** بررسی رمز عبور */
export function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}
