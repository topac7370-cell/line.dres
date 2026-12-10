/**
 * تست دود (smoke) رندر صفحات — بدون مرورگر
 * همه مسیرهای مهم را با react-dom/server رندر می‌کند و خطاهای زمان اجرا را می‌گیرد.
 * اجرا: node scripts/ssr-smoke.mjs
 */
import { createServer } from 'vite';
import { renderToString } from 'react-dom/server';
import { createElement } from 'react';
// react-router-dom باید همان نمونه‌ای باشد که vite از آن استفاده می‌کند (externalized)
import { MemoryRouter } from 'react-router-dom';

// ── استاب‌های محیط مرورگر برای Node ──
const storage = new Map();
globalThis.localStorage = {
  getItem: (k) => (storage.has(k) ? storage.get(k) : null),
  setItem: (k, v) => storage.set(k, String(v)),
  removeItem: (k) => storage.delete(k),
};
globalThis.sessionStorage = globalThis.localStorage;
// document/window عمداً تعریف نمی‌شوند تا مسیر SSR (بدون loading) تست شود
// crypto.randomUUID به‌صورت بومی در Node موجود است

const ROUTES = [
  '/',
  '/shop',
  '/category/women',
  '/category/men',
  '/product/women-classic-manto-black',
  '/product/nonexistent-product',
  '/search',
  '/search?q=%D9%85%D8%A7%D9%86%D8%AA%D9%88',
  '/cart',
  '/checkout',
  '/login',
  '/register',
  '/profile',
  '/orders',
  '/orders/RA990001',
  '/wishlist',
  '/about',
  '/contact',
  '/payment/result',
  '/payment/result?code=RA123&status=success',
  '/payment/sandbox',
  '/payment/sandbox?code=RA123',
  '/admin',
  '/admin/products',
  '/admin/products/new',
  '/admin/products/someid',
  '/admin/categories',
  '/admin/orders',
  '/admin/orders/someid',
  '/admin/users',
  '/admin/coupons',
  '/admin/inventory',
  '/admin/reports',
  '/admin/messages',
  '/this-page-does-not-exist',
];

const vite = await createServer({
  root: new URL('..', import.meta.url).pathname,
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  logLevel: 'error',
});

let failed = 0;
try {
  const { default: App } = await vite.ssrLoadModule('/src/App.jsx');
  const { AuthProvider } = await vite.ssrLoadModule('/src/context/AuthContext.jsx');
  const { CartProvider } = await vite.ssrLoadModule('/src/context/CartContext.jsx');
  const { ToastProvider } = await vite.ssrLoadModule('/src/context/ToastContext.jsx');

  for (const route of ROUTES) {
    try {
      const html = renderToString(
        createElement(
          MemoryRouter,
          { initialEntries: [route] },
          createElement(
            ToastProvider,
            null,
            createElement(
              AuthProvider,
              null,
              createElement(CartProvider, null, createElement(App))
            )
          )
        )
      );
      if (!html || html.length < 50) throw new Error('خروجی رندر خالی است');
      console.log(`✅ ${route}  (${html.length} بایت)`);
    } catch (err) {
      failed++;
      console.error(`❌ ${route}\n   ${err.message}`);
    }
  }
} finally {
  await vite.close();
}

console.log(failed === 0 ? '\n🎉 همه مسیرها با موفقیت رندر شدند' : `\n💥 ${failed} مسیر خطا دارد`);
process.exit(failed === 0 ? 0 : 1);
