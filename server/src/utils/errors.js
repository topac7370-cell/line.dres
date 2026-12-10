/** خطای برنامه‌ای با کد وضعیت HTTP */
export class AppError extends Error {
  constructor(message, status = 400, code = 'BAD_REQUEST') {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export const badRequest = (msg, code = 'BAD_REQUEST') => new AppError(msg, 400, code);
export const unauthorized = (msg = 'ابتدا وارد حساب کاربری شوید') => new AppError(msg, 401, 'UNAUTHORIZED');
export const forbidden = (msg = 'دسترسی مجاز نیست') => new AppError(msg, 403, 'FORBIDDEN');
export const notFound = (msg = 'موردی یافت نشد') => new AppError(msg, 404, 'NOT_FOUND');
export const conflict = (msg = 'درخواست تکراری است') => new AppError(msg, 409, 'CONFLICT');
