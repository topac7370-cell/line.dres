/**
 * داده‌های اولیه نمونه فروشگاه رها استور
 *
 * ⚠️ تمام اطلاعات این فایل «نمونه» هستند و فقط برای نمایش و تست فروشگاه
 * استفاده می‌شوند؛ سفارش‌های واقعی کاربران از مسیر فروشگاه ثبت می‌شوند
 * و با فیلد `isSample` از داده‌های نمونه تفکیک شده‌اند.
 *
 * اجرا:  node prisma/seed.js   یا   npx prisma db seed
 * این اسکریپت چندباره‌اجرا (idempotent) است.
 */
import 'dotenv/config';
import bcrypt from 'bcryptjs';
import { PrismaClient } from '../src/generated/index.js';
import { PrismaPg } from '@prisma/adapter-pg';

const adapter = new PrismaPg(process.env.DATABASE_URL);
const prisma = new PrismaClient({ adapter });

// ───────────────────────── دسته‌بندی‌ها ─────────────────────────
const categories = [
  {
    name: 'پوشاک زنانه',
    slug: 'women',
    gender: 'WOMEN',
    description: 'مجموعه‌ای از مانتو، بلوز، پیراهن و لباس‌های زنانه با طراحی مدرن و کیفیت عالی',
    image: '/images/categories/women.jpg',
    sortOrder: 1,
  },
  {
    name: 'پوشاک مردانه',
    slug: 'men',
    gender: 'MEN',
    description: 'کت و شلوار، پیراهن، هودی و شلوار مردانه با پارچه‌های درجه‌یک و دوخت حرفه‌ای',
    image: '/images/categories/men.jpg',
    sortOrder: 2,
  },
];

// ───────────────────────── محصولات نمونه ─────────────────────────
const products = [
  // زنانه
  {
    name: 'مانتو کلاسیک مشکی راشا',
    slug: 'women-classic-manto-black',
    categorySlug: 'women',
    brand: 'روشا',
    price: 4850000,
    discountPrice: 4250000,
    description:
      'مانتو کلاسیک مشکی با پارچه فاخر و برش مدرن؛ مناسب استفاده روزانه و مجالس. آستر کامل، دوخت تمیز و سایزبندی کامل. قابل شست‌وشو با ماشین لباسشویی در دمای ملایم.',
    images: ['/images/products/women-manto.jpg'],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['مشکی', 'سرمه‌ای'],
    stock: 18,
    isFeatured: true,
    soldCount: 42,
  },
  {
    name: 'بلوز ساتن کرم مونا',
    slug: 'women-satin-blouse-cream',
    categorySlug: 'women',
    brand: 'مونا',
    price: 2150000,
    discountPrice: null,
    description:
      'بلوز زنانه از جنس ساتن نرم با رنگ کرم شیری و یقه مدرن. براقیت ملایم پارچه، مناسب مهمانی و محیط کار. سایزبندی S تا XL.',
    images: ['/images/products/women-blouse.jpg'],
    sizes: ['S', 'M', 'L'],
    colors: ['کرم', 'شیری'],
    stock: 25,
    isFeatured: false,
    soldCount: 31,
  },
  {
    name: 'پیراهن زنانه سفید آرمین',
    slug: 'women-white-shirt-armin',
    categorySlug: 'women',
    brand: 'آرمین',
    price: 1790000,
    discountPrice: 1490000,
    description:
      'پیراهن زنانه سفید با پارچه نخی درجه‌یک و یقه کلاسیک. اتوپذیری بالا و مناسب ست‌های رسمی و اسپرت. تخفیف ویژه فصل.',
    images: ['/images/products/women-shirt.jpg'],
    sizes: ['S', 'M', 'L'],
    colors: ['سفید'],
    stock: 30,
    isFeatured: false,
    soldCount: 27,
  },
  {
    name: 'کاپشن بارانی زنانه کارن',
    slug: 'women-raincoat-karen',
    categorySlug: 'women',
    brand: 'کارن',
    price: 5900000,
    discountPrice: null,
    description:
      'کاپشن بارانی زنانه ضدآب با آستر گرم و کلاه جداشونده. مناسب فصل پاییز و زمستان، سبک و در عین حال گرم. سایزبندی M تا XL.',
    images: ['/images/products/women-raincoat.jpg'],
    sizes: ['M', 'L', 'XL'],
    colors: ['زیتونی', 'مشکی'],
    stock: 12,
    isFeatured: true,
    soldCount: 19,
  },
  {
    name: 'شومیز چاپدار نیل',
    slug: 'women-printed-shirt-nil',
    categorySlug: 'women',
    brand: 'نیل',
    price: 2450000,
    discountPrice: 1990000,
    description:
      'شومیز زنانه با طرح چاپدار خاص و پارچه لطیف. مناسب استفاده روزمره و دورهمی‌ها؛ به‌راحتی با شلوار جین یا دامن ست می‌شود.',
    images: ['/images/products/women-print.jpg'],
    sizes: ['S', 'M', 'L'],
    colors: ['آبی'],
    stock: 22,
    isFeatured: false,
    soldCount: 24,
  },
  {
    name: 'هودی زنانه اورجینال رها',
    slug: 'women-hoodie-raha',
    categorySlug: 'women',
    brand: 'اسپرت رها',
    price: 3250000,
    discountPrice: null,
    description:
      'هودی زنانه اورجینال با پارچه فوتر نرم، کلاه دو لایه و جیب کانگورو. مناسب استایل کژوال و ورزشی. جدیدترین محصول فروشگاه.',
    images: ['/images/products/women-hoodie.jpg'],
    sizes: ['S', 'M', 'L', 'XL'],
    colors: ['خاکستری', 'صورتی'],
    stock: 20,
    isFeatured: false,
    soldCount: 15,
  },
  // مردانه
  {
    name: 'کت و شلوار مردانه کلاسیک',
    slug: 'men-suit-classic',
    categorySlug: 'men',
    brand: 'کلاسیک',
    price: 12500000,
    discountPrice: 10900000,
    description:
      'کت و شلوار مردانه دو تکه با پارچه ویسکوز-پشمی و برش ایتالیایی. مناسب مجالس رسمی و اداری؛ همراه با پشتیبانی اصلاح رایگان سرآستین و قد شلوار.',
    images: ['/images/products/men-suit.jpg'],
    sizes: ['46', '48', '50', '52'],
    colors: ['مشکی', 'سرمه‌ای'],
    stock: 10,
    isFeatured: true,
    soldCount: 21,
  },
  {
    name: 'پیراهن مردانه آبی آرمین',
    slug: 'men-blue-shirt-armin',
    categorySlug: 'men',
    brand: 'آرمین',
    price: 2350000,
    discountPrice: null,
    description:
      'پیراهن مردانه آبی آسمانی با پارچه نخی تنفس‌پذیر و یقه کلاسیک. اتوپذیری عالی، مناسب محیط کار و مهمانی. سایزبندی M تا XL.',
    images: ['/images/products/men-shirt.jpg'],
    sizes: ['M', 'L', 'XL'],
    colors: ['آبی آسمانی'],
    stock: 35,
    isFeatured: false,
    soldCount: 48,
  },
  {
    name: 'هودی مردانه مشکی رها',
    slug: 'men-black-hoodie-raha',
    categorySlug: 'men',
    brand: 'اسپرت رها',
    price: 3450000,
    discountPrice: 2890000,
    description:
      'هودی مردانه مشکی با پارچه سنگین ۳۲۰ گرمی، چاپ مقاوم و کلاه دو لایه. پرفروش‌ترین محصول فروشگاه در دسته مردانه.',
    images: ['/images/products/men-hoodie.jpg'],
    sizes: ['M', 'L', 'XL'],
    colors: ['مشکی'],
    stock: 24,
    isFeatured: true,
    soldCount: 56,
  },
  {
    name: 'شلوار جین مردانه دیاموند',
    slug: 'men-jeans-diamond',
    categorySlug: 'men',
    brand: 'دیاموند',
    price: 3150000,
    discountPrice: null,
    description:
      'شلوار جین مردانه با کشسانی مناسب و شست‌وشوی مقاوم. برش مدرن اسکینی-استریت، مناسب استایل روزمره. سایزبندی ۳۰ تا ۳۶.',
    images: ['/images/products/men-jeans.jpg'],
    sizes: ['30', '32', '34', '36'],
    colors: ['آبی تیره'],
    stock: 28,
    isFeatured: false,
    soldCount: 37,
  },
  {
    name: 'تیشرت پولار مردانه کارن',
    slug: 'men-polo-tee-karen',
    categorySlug: 'men',
    brand: 'کارن',
    price: 1650000,
    discountPrice: 1350000,
    description:
      'تیشرت پولار مردانه با پارچه پولار گرم و یقه شمعی. مناسب فصل سرد و استایل کژوال؛ رنگ سبز زیتونی با تخفیف ویژه.',
    images: ['/images/products/men-tshirt.jpg'],
    sizes: ['M', 'L', 'XL'],
    colors: ['سبز زیتونی'],
    stock: 40,
    isFeatured: false,
    soldCount: 33,
  },
  {
    name: 'کاپشن چرم مردانه کلاسیک',
    slug: 'men-leather-jacket-classic',
    categorySlug: 'men',
    brand: 'کلاسیک',
    price: 9800000,
    discountPrice: null,
    description:
      'کاپشن چرم مردانه طبیعی با آستر پشمی و زیپ‌های فلزی باکیفیت. طراحی جاودانه، مناسب فصل سرد. جدیدترین محصول دسته مردانه.',
    images: ['/images/products/men-leather.jpg'],
    sizes: ['L', 'XL'],
    colors: ['قهوه‌ای'],
    stock: 8,
    isFeatured: false,
    soldCount: 12,
  },
];

// ───────────────────────── کدهای تخفیف نمونه ─────────────────────────
const coupons = [
  {
    code: 'OFF10',
    type: 'PERCENT',
    value: 10,
    minOrder: 1000000,
    maxUses: 100,
    expiresAt: new Date('2027-12-31T23:59:59Z'),
    isActive: true,
  },
  {
    code: 'TAKHFIF200',
    type: 'AMOUNT',
    value: 200000,
    minOrder: 3000000,
    maxUses: null,
    expiresAt: null,
    isActive: true,
  },
];

// ───────────────────────── کاربران نمونه ─────────────────────────
const sampleUsers = [
  { name: 'سارا محمدی', mobile: '09121111111', email: 'sara@example.com' },
  { name: 'رضا کریمی', mobile: '09122222222', email: 'reza@example.com' },
  { name: 'مریم احمدی', mobile: '09123333333', email: 'maryam@example.com' },
];
const SAMPLE_PASSWORD = 'User@1234';

const daysAgo = (n) => new Date(Date.now() - n * 24 * 60 * 60 * 1000);

async function main() {
  console.log('🌱 شروع درج داده‌های نمونه...');

  // ── دسته‌بندی‌ها ──
  const categoryMap = {};
  for (const c of categories) {
    const cat = await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, description: c.description, image: c.image, gender: c.gender, sortOrder: c.sortOrder },
      create: c,
    });
    categoryMap[c.slug] = cat;
  }
  console.log(`✅ ${categories.length} دسته‌بندی`);

  // ── محصولات ──
  const productMap = {};
  let createdProducts = 0;
  for (const p of products) {
    const { categorySlug, ...data } = p;
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      productMap[p.slug] = existing;
      continue;
    }
    const created = await prisma.product.create({
      data: { ...data, categoryId: categoryMap[categorySlug].id },
    });
    productMap[p.slug] = created;
    createdProducts++;
  }
  console.log(`✅ ${createdProducts} محصول جدید (${products.length} مجموع)`);

  // ── کدهای تخفیف ──
  for (const c of coupons) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: c,
    });
  }
  console.log(`✅ ${coupons.length} کد تخفیف نمونه`);

  // ── ادمین ──
  const adminMobile = process.env.ADMIN_MOBILE || '09120000000';
  const adminPassword = process.env.ADMIN_PASSWORD || 'Admin@123456';
  const adminName = process.env.ADMIN_NAME || 'مدیر فروشگاه';
  await prisma.user.upsert({
    where: { mobile: adminMobile },
    update: {},
    create: {
      name: adminName,
      mobile: adminMobile,
      email: 'admin@rahastore.ir',
      passwordHash: await bcrypt.hash(adminPassword, 10),
      role: 'ADMIN',
    },
  });
  console.log(`✅ حساب ادمین (${adminMobile})`);

  // ── کاربران نمونه ──
  const samplePasswordHash = await bcrypt.hash(SAMPLE_PASSWORD, 10);
  const userMap = {};
  for (const u of sampleUsers) {
    const user = await prisma.user.upsert({
      where: { mobile: u.mobile },
      update: {},
      create: { ...u, passwordHash: samplePasswordHash, role: 'CUSTOMER' },
    });
    userMap[u.mobile] = user;
  }
  console.log(`✅ ${sampleUsers.length} کاربر نمونه (رمز: ${SAMPLE_PASSWORD})`);

  // ── سفارش‌های نمونه (isSample = true) ──
  const sampleOrders = [
    {
      orderCode: 'RA-SAMPLE-01',
      user: '09121111111',
      status: 'DELIVERED',
      items: [
        { slug: 'women-classic-manto-black', qty: 1, size: 'M', color: 'مشکی' },
        { slug: 'women-satin-blouse-cream', qty: 1, size: 'S', color: 'کرم' },
      ],
      couponCode: 'OFF10',
      discount: 640000,
      days: 13,
    },
    {
      orderCode: 'RA-SAMPLE-02',
      user: '09122222222',
      status: 'SHIPPED',
      items: [{ slug: 'men-black-hoodie-raha', qty: 1, size: 'L', color: 'مشکی' }],
      couponCode: '',
      discount: 0,
      days: 9,
    },
    {
      orderCode: 'RA-SAMPLE-03',
      user: '09123333333',
      status: 'PAID',
      items: [
        { slug: 'women-white-shirt-armin', qty: 1, size: 'M', color: 'سفید' },
        { slug: 'women-printed-shirt-nil', qty: 1, size: 'S', color: 'آبی' },
      ],
      couponCode: '',
      discount: 0,
      days: 6,
    },
    {
      orderCode: 'RA-SAMPLE-04',
      user: '09122222222',
      status: 'PAID',
      items: [{ slug: 'men-suit-classic', qty: 1, size: '48', color: 'سرمه‌ای' }],
      couponCode: 'TAKHFIF200',
      discount: 200000,
      days: 3,
    },
    {
      orderCode: 'RA-SAMPLE-05',
      user: '09121111111',
      status: 'FAILED',
      items: [{ slug: 'men-jeans-diamond', qty: 1, size: '32', color: 'آبی تیره' }],
      couponCode: '',
      discount: 0,
      days: 2,
    },
    {
      orderCode: 'RA-SAMPLE-06',
      user: '09123333333',
      status: 'PAID',
      items: [
        { slug: 'men-polo-tee-karen', qty: 2, size: 'L', color: 'سبز زیتونی' },
        { slug: 'women-hoodie-raha', qty: 1, size: 'S', color: 'صورتی' },
      ],
      couponCode: '',
      discount: 0,
      days: 1,
    },
  ];

  let createdOrders = 0;
  for (const o of sampleOrders) {
    const exists = await prisma.order.findUnique({ where: { orderCode: o.orderCode } });
    if (exists) continue;

    const items = o.items.map((it) => {
      const p = productMap[it.slug];
      const unitPrice = p.discountPrice ?? p.price;
      return {
        productId: p.id,
        name: p.name,
        price: unitPrice,
        size: it.size,
        color: it.color,
        quantity: it.qty,
      };
    });
    const subtotal = items.reduce((s, i) => s + i.price * i.quantity, 0);
    const shippingFee = subtotal >= 2500000 ? 0 : 59000;
    const total = subtotal - o.discount + shippingFee;
    const createdAt = daysAgo(o.days);

    await prisma.order.create({
      data: {
        orderCode: o.orderCode,
        userId: userMap[o.user].id,
        status: o.status,
        subtotal,
        discount: o.discount,
        shippingFee,
        total,
        couponCode: o.couponCode,
        recipientName: userMap[o.user].name,
        mobile: o.user,
        province: 'تهران',
        city: 'تهران',
        postalCode: '1234567890',
        addressLine: 'تهران، خیابان آزادی، پلاک ۱۲، واحد ۳ (نمونه)',
        note: '',
        idempotencyKey: `seed-${o.orderCode}`,
        isSample: true, // ← تفکیک داده نمونه از سفارش‌های واقعی
        paidAt: ['PAID', 'SHIPPED', 'DELIVERED'].includes(o.status) ? createdAt : null,
        createdAt,
        updatedAt: createdAt,
        items: { create: items },
        ...(o.status !== 'PENDING'
          ? {
              payment: {
                create: {
                  amount: total,
                  authority: `sandbox-sample-${o.orderCode}`,
                  refId: o.status === 'FAILED' ? null : String(880000000000 + createdOrders),
                  status: o.status === 'FAILED' ? 'FAILED' : 'SUCCESS',
                  isSandbox: true,
                },
              },
            }
          : {}),
      },
    });
    createdOrders++;
  }
  console.log(`✅ ${createdOrders} سفارش نمونه`);

  // ── نظرات نمونه ──
  const sampleReviews = [
    { slug: 'women-classic-manto-black', user: '09121111111', rating: 5, comment: 'کیفیت پارچه عالی بود، دقیقاً مثل عکس سایت بود. خرید رضایت‌بخشی بود.' },
    { slug: 'women-satin-blouse-cream', user: '09123333333', rating: 4, comment: 'بلوز قشنگی است، فقط سایز کمی بزرگ بود. در کل راضی‌ام.' },
    { slug: 'women-satin-blouse-cream', user: '09121111111', rating: 5, comment: 'رنگ کرم خیلی شیک بود و به همه چیز می‌خورد.' },
    { slug: 'men-black-hoodie-raha', user: '09122222222', rating: 5, comment: 'خیلی راحت و باکیفیت بود. پارچه‌اش سنگین و مرغوب است.' },
    { slug: 'men-blue-shirt-armin', user: '09122222222', rating: 4, comment: 'پیراهن خوبی است، اتو هم نمی‌خواهد. ارسال هم سریع بود.' },
    { slug: 'men-suit-classic', user: '09122222222', rating: 5, comment: 'کت و شلوار فوق‌العاده‌ای بود. پارچه عالی و دوخت تمیز.' },
    { slug: 'women-white-shirt-armin', user: '09123333333', rating: 5, comment: 'سفید خالص و لطیف. با شلوار جین عالی شد.' },
  ];
  let createdReviews = 0;
  for (const r of sampleReviews) {
    const p = productMap[r.slug];
    const u = userMap[r.user];
    const exists = await prisma.review.findUnique({
      where: { productId_userId: { productId: p.id, userId: u.id } },
    });
    if (exists) continue;
    await prisma.review.create({
      data: { productId: p.id, userId: u.id, rating: r.rating, comment: r.comment },
    });
    createdReviews++;
  }
  console.log(`✅ ${createdReviews} نظر نمونه`);

  // ── علاقه‌مندی نمونه ──
  const sarah = userMap['09121111111'];
  for (const slug of ['women-classic-manto-black', 'men-leather-jacket-classic']) {
    await prisma.wishlist.upsert({
      where: { userId_productId: { userId: sarah.id, productId: productMap[slug].id } },
      update: {},
      create: { userId: sarah.id, productId: productMap[slug].id },
    });
  }
  console.log('✅ علاقه‌مندی‌های نمونه');

  // ── به‌روزرسانی میانگین امتیاز محصولات ──
  const allProducts = await prisma.product.findMany({ select: { id: true } });
  for (const p of allProducts) {
    const agg = await prisma.review.aggregate({
      where: { productId: p.id },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.product.update({
      where: { id: p.id },
      data: { avgRating: agg._avg.rating ?? 0, reviewCount: agg._count },
    });
  }
  console.log('✅ میانگین امتیازها به‌روزرسانی شد');

  console.log('\n🎉 داده‌های نمونه با موفقیت درج شدند.');
  console.log('   ورود ادمین   : ' + adminMobile + ' / ' + adminPassword);
  console.log('   کاربر نمونه  : 09121111111 / ' + SAMPLE_PASSWORD);
}

main()
  .catch((e) => {
    console.error('❌ خطا در درج داده‌های نمونه:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
