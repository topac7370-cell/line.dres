/**
 * نقطه ورود سرور فروشگاه رها استور
 */
import env from './config.js';
import app from './app.js';
import prisma from './db.js';

const PORT = env.PORT;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log('──────────────────────────────────────────────');
  console.log('  🛍️  RAHA STORE — سرور فروشگاه رها استور');
  console.log(`  ▸ آدرس API : http://localhost:${PORT}/api`);
  console.log(`  ▸ حالت پرداخت: ${env.PAYMENT_MODE === 'sandbox' ? 'آزمایشی (sandbox)' : 'واقعی (live)'}`);
  console.log('──────────────────────────────────────────────');
});

/**
 * پاک‌سازی سفارش‌های مانده در «در انتظار پرداخت» بیش از ۲ ساعت
 * (موجودی محصولات و سهم کد تخفیف به انبار برمی‌گردد)
 */
async function cleanupPendingOrders() {
  try {
    const { cancelOrder } = await import('./services/payment.js');
    const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
    const stale = await prisma.order.findMany({
      where: { status: 'PENDING', createdAt: { lt: cutoff } },
      include: { items: true, payment: true },
    });
    for (const order of stale) {
      await cancelOrder(order);
      console.log(`⏳ سفارش منقضی ${order.orderCode} لغو شد و موجودی بازگردانده شد`);
    }
  } catch (err) {
    console.error('خطا در پاک‌سازی سفارش‌های معلق:', err.message);
  }
}

// هر ۳۰ دقیقه بررسی شود
const cleanupTimer = setInterval(cleanupPendingOrders, 30 * 60 * 1000);

function shutdown() {
  clearInterval(cleanupTimer);
  server.close(async () => {
    await prisma.$disconnect();
    process.exit(0);
  });
  // خروج اجباری بعد از ۵ ثانیه
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
});
