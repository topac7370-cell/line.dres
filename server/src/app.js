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

// ── صفحه وضعیت سرور (ریشه پورت 4000) ──
app.get('/', (req, res) => {
  // لینک فروشگاه: در محیط پیش‌نمایش، پورت 5173 از همان هاست مشتق می‌شود
  const host = req.headers.host || 'localhost:4000';
  let storeUrl = 'http://localhost:5173';
  if (/^4000-/.test(host)) storeUrl = `https://${host.replace(/^4000-/, '5173-')}`;
  else if (/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)) storeUrl = `http://${host.replace(/:\d+$/, ':5173')}`;

  res.type('html').send(`<!doctype html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>RAHA STORE API — سرور فروشگاه رها استور</title>
<style>
  :root { --bg:#0e0e0f; --panel:#17171a; --border:#2a2a2e; --gold:#c9a44c; --cream:#efe6d3; --muted:#9a958c; --green:#4ade80; }
  * { box-sizing:border-box; margin:0; padding:0; }
  body { background:var(--bg); color:var(--cream); font-family:Vazirmatn,Tahoma,Segoe UI,sans-serif; min-height:100vh; display:flex; align-items:center; justify-content:center; padding:32px 16px; }
  .card { width:100%; max-width:640px; background:var(--panel); border:1px solid var(--border); border-radius:16px; padding:32px 28px; }
  h1 { font-size:22px; color:var(--gold); margin-bottom:4px; }
  .sub { color:var(--muted); font-size:13px; margin-bottom:20px; }
  .status { display:flex; align-items:center; gap:8px; background:#101410; border:1px solid #1e3a2a; border-radius:10px; padding:10px 14px; font-size:14px; margin-bottom:18px; }
  .dot { width:9px; height:9px; border-radius:50%; background:var(--muted); }
  .dot.ok { background:var(--green); box-shadow:0 0 8px var(--green); }
  .dot.err { background:#f87171; }
  .links { display:grid; grid-template-columns:repeat(auto-fit,minmax(180px,1fr)); gap:10px; margin-bottom:18px; }
  a.btn { display:block; background:#1d1d21; border:1px solid var(--border); color:var(--cream); text-decoration:none; border-radius:10px; padding:12px 14px; font-size:13.5px; transition:.15s; text-align:center; }
  a.btn:hover { border-color:var(--gold); color:var(--gold); }
  a.btn.primary { background:var(--gold); color:#141414; border-color:var(--gold); font-weight:700; }
  a.btn.primary:hover { filter:brightness(1.08); color:#141414; }
  .meta { border-top:1px solid var(--border); padding-top:14px; font-size:12.5px; color:var(--muted); line-height:2; }
  .meta b { color:var(--cream); font-weight:600; }
  code { background:#101012; border:1px solid var(--border); border-radius:6px; padding:1px 7px; font-size:12px; direction:ltr; display:inline-block; }
</style>
</head>
<body>
<div class="card">
  <h1>🛍️ RAHA STORE API</h1>
  <div class="sub">سرور بک‌اند فروشگاه اینترنتی رها استور — Express + PostgreSQL + Prisma</div>
  <div class="status"><span class="dot" id="dot"></span><span id="st">در حال بررسی وضعیت…</span></div>
  <div class="links">
    <a class="btn primary" href="${storeUrl}">🛍️ ورود به فروشگاه (پورت 5173)</a>
    <a class="btn" href="/api/health">❤️ سلامت سرور</a>
    <a class="btn" href="/api/products?limit=3">📦 نمونه محصولات</a>
    <a class="btn" href="/api/categories">🗂 دسته‌بندی‌ها</a>
  </div>
  <div class="meta">
    وضعیت پرداخت: <b>${env.PAYMENT_MODE === 'live' ? '🟢 پرداخت واقعی (زرین‌پال)' : '🧪 آزمایشی (sandbox) — پول واقعی جابه‌جا نمی‌شود'}</b><br>
    ورود ادمین: <code>09120000000</code> / <code>Admin@123456</code> در <b>پنل مدیریت فروشگاه</b><br>
    راهنمای نصب و عیب‌یابی: فایل <b>README.md</b> در ریشه پروژه
  </div>
</div>
<script>
  fetch('/api/health').then(r => r.json()).then(d => {
    document.getElementById('dot').className = 'dot ok';
    document.getElementById('st').textContent = 'سرور فعال است — ' + d.name + ' | حالت پرداخت: ' + d.mode;
  }).catch(() => {
    document.getElementById('dot').className = 'dot err';
    document.getElementById('st').textContent = 'سرور در دسترس نیست';
  });
</script>
</body>
</html>`);
});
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
