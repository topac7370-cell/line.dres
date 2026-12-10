/**
 * ساختار اپلیکیشن Express — فروشگاه رها استور
 */
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import env from './config.js';
import { generalLimiter } from './middleware/rateLimit.js';
import { errorHandler, notFoundHandler } from './middleware/error.js';

import authRoutes from './routes/auth.js';
import productRoutes from './routes/products.js';
import categoryRoutes from './routes/categories.js';
import couponRoutes from './routes/coupons.js';
import orderRoutes from './routes/orders.js';
import paymentRoutes from './routes/payments.js';
import wishlistRoutes from './routes/wishlist.js';
import addressRoutes from './routes/addresses.js';
import userRoutes from './routes/users.js';
import contactRoutes from './routes/contact.js';
import adminRoutes from './routes/admin.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();

// ── امنیت ──
app.set('trust proxy', 1);
app.use(
  helmet({
    contentSecurityPolicy: false, // اجازه اجرای اسکریپت‌های فرانت‌اند در dev
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);
app.use(
  cors({
    origin: [env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'],
    credentials: true, // کوکی JWT بین دامنه‌ها
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
app.use(generalLimiter);

// فایل‌های آپلودشده (تصاویر محصولات)
app.use('/uploads', express.static(path.join(process.cwd(), 'uploads'), { maxAge: '7d' }));

// ── مسیرهای API ──
app.get('/api/health', (_req, res) =>
  res.json({ ok: true, name: 'RAHA STORE API', mode: env.PAYMENT_MODE })
);
app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/addresses', addressRoutes);
app.use('/api/users', userRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api/admin', adminRoutes);

// ── مدیریت خطا ──
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
