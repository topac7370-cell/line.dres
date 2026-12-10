import { Router } from 'express';
import { z } from 'zod';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import multer from 'multer';
import prisma from '../db.js';
import { requireAdmin } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound, badRequest, conflict } from '../utils/errors.js';
import { sanitizeText, sanitizeMultiline } from '../utils/sanitize.js';
import { cancelOrder } from '../services/payment.js';
import env from '../config.js';

const router = Router();
router.use(requireAdmin); // همه مسیرهای پنل مدیریت فقط برای ادمین

/** تولید slug انگلیسی/عددی — اگر نام فارسی بود، شناسه کوتاه جایگزین می‌شود */
const slugify = (text) => {
  const slug = sanitizeText(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug || `p-${Date.now().toString(36)}`;
};

// ───────────────────────── داشبورد آماری ─────────────────────────

router.get('/stats', async (_req, res, next) => {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const d14 = new Date(now.getTime() - 13 * 24 * 60 * 60 * 1000);
    d14.setHours(0, 0, 0, 0);

    const [revenueAgg, ordersCount, todayCount, customers, productCount, lowStock, recentOrders, paidOrders] =
      await Promise.all([
        prisma.order.aggregate({
          where: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] }, isSample: false }, // فقط سفارش‌های واقعی
          _sum: { total: true },
        }),
        prisma.order.count({ where: { isSample: false } }),
        prisma.order.count({ where: { createdAt: { gte: startOfToday }, isSample: false } }),
        prisma.user.count({ where: { role: 'CUSTOMER' } }),
        prisma.product.count({ where: { isActive: true } }),
        prisma.product.findMany({
          where: { isActive: true, stock: { lte: 5 } },
          orderBy: { stock: 'asc' },
          take: 8,
          select: { id: true, name: true, slug: true, stock: true, images: true },
        }),
        prisma.order.findMany({
          where: { isSample: false },
          orderBy: { createdAt: 'desc' },
          take: 8,
          include: { user: { select: { name: true, mobile: true } }, _count: { select: { items: true } } },
        }),
        prisma.order.findMany({
          where: { status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] }, createdAt: { gte: d14 }, isSample: false },
          select: { total: true, createdAt: true },
        }),
      ]);

    // فروش روزانه ۱۴ روز اخیر
    const salesByDay = [];
    for (let i = 13; i >= 0; i--) {
      const day = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
      const key = day.toISOString().slice(0, 10);
      const label = `${day.getDate()}/${day.getMonth() + 1}`;
      const total = paidOrders
        .filter((o) => o.createdAt.toISOString().slice(0, 10) === key)
        .reduce((s, o) => s + o.total, 0);
      salesByDay.push({ day: key, label, total });
    }

    // پرفروش‌ترین محصولات
    const topProducts = await prisma.product.findMany({
      orderBy: { soldCount: 'desc' },
      take: 5,
      select: { id: true, name: true, slug: true, soldCount: true, price: true, discountPrice: true, images: true },
    });

    res.json({
      revenue: revenueAgg._sum.total ?? 0,
      ordersCount,
      todayCount,
      customers,
      productCount,
      lowStock,
      salesByDay,
      topProducts,
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        orderCode: o.orderCode,
        status: o.status,
        total: o.total,
        isSample: o.isSample,
        createdAt: o.createdAt,
        customer: o.user.name,
        itemCount: o._count.items,
      })),
    });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── مدیریت محصولات ─────────────────────────

const productSchema = z.object({
  name: z.string().trim().min(3, 'نام محصول حداقل ۳ حرف باشد').max(120),
  description: z.string().max(4000).optional().default(''),
  brand: z.string().trim().max(60).optional().default(''),
  price: z.coerce.number().int().min(0, 'قیمت نامعتبر است'),
  discountPrice: z.coerce.number().int().min(0).nullable().optional(),
  images: z.array(z.string().max(300)).max(8).optional().default([]),
  sizes: z.array(z.string().max(20)).max(20).optional().default([]),
  colors: z.array(z.string().max(40)).max(20).optional().default([]),
  stock: z.coerce.number().int().min(0).default(0),
  isFeatured: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
  categoryId: z.string().min(1, 'دسته‌بندی را انتخاب کنید'),
  slug: z.string().max(140).optional().default(''),
});

router.get('/products', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 20;
    const search = String(req.query.search || '').slice(0, 100);
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { brand: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: { select: { name: true, slug: true } } },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});

router.get('/products/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw notFound('محصول یافت نشد');
    res.json({ product });
  } catch (err) {
    next(err);
  }
});

router.post('/products', validate(productSchema), async (req, res, next) => {
  try {
    const v = req.valid;
    if (v.discountPrice != null && v.discountPrice >= v.price) {
      throw badRequest('قیمت تخفیف‌خورده باید کمتر از قیمت اصلی باشد');
    }
    const category = await prisma.category.findUnique({ where: { id: v.categoryId } });
    if (!category) throw notFound('دسته‌بندی یافت نشد');

    let slug = slugify(v.slug || v.name);
    const dup = await prisma.product.findUnique({ where: { slug } });
    if (dup) slug = `${slug}-${Date.now().toString(36)}`;

    const product = await prisma.product.create({
      data: {
        name: sanitizeText(v.name),
        slug,
        description: sanitizeMultiline(v.description).slice(0, 4000),
        brand: sanitizeText(v.brand),
        price: v.price,
        discountPrice: v.discountPrice ?? null,
        images: v.images,
        sizes: v.sizes,
        colors: v.colors,
        stock: v.stock,
        isFeatured: v.isFeatured,
        isActive: v.isActive,
        categoryId: v.categoryId,
      },
    });
    res.status(201).json({ product, message: 'محصول ایجاد شد' });
  } catch (err) {
    next(err);
  }
});

router.put('/products/:id', validate(productSchema), async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFound('محصول یافت نشد');
    const v = req.valid;
    if (v.discountPrice != null && v.discountPrice >= v.price) {
      throw badRequest('قیمت تخفیف‌خورده باید کمتر از قیمت اصلی باشد');
    }
    const category = await prisma.category.findUnique({ where: { id: v.categoryId } });
    if (!category) throw notFound('دسته‌بندی یافت نشد');

    const product = await prisma.product.update({
      where: { id: existing.id },
      data: {
        name: sanitizeText(v.name),
        description: sanitizeMultiline(v.description).slice(0, 4000),
        brand: sanitizeText(v.brand),
        price: v.price,
        discountPrice: v.discountPrice ?? null,
        images: v.images,
        sizes: v.sizes,
        colors: v.colors,
        stock: v.stock,
        isFeatured: v.isFeatured,
        isActive: v.isActive,
        categoryId: v.categoryId,
      },
    });
    res.json({ product, message: 'محصول به‌روزرسانی شد' });
  } catch (err) {
    next(err);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { orderItems: true } } },
    });
    if (!product) throw notFound('محصول یافت نشد');
    if (product._count.orderItems > 0) {
      // محصول در سفارش‌ها وجود دارد → حذف فیزیکی ممکن نیست؛ غیرفعال می‌شود
      await prisma.product.update({ where: { id: product.id }, data: { isActive: false } });
      return res.json({ message: 'این محصول در سفارش‌ها ثبت شده و غیرفعال شد (حذف فیزیکی ممکن نیست)' });
    }
    await prisma.product.delete({ where: { id: product.id } });
    res.json({ message: 'محصول حذف شد' });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── مدیریت دسته‌بندی‌ها ─────────────────────────

const categorySchema = z.object({
  name: z.string().trim().min(2).max(60),
  slug: z.string().trim().max(60).optional().default(''),
  gender: z.enum(['WOMEN', 'MEN', 'UNISEX']).default('UNISEX'),
  description: z.string().max(500).optional().default(''),
  image: z.string().max(300).optional().default(''),
  isActive: z.boolean().optional().default(true),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

router.get('/categories', async (_req, res, next) => {
  try {
    const items = await prisma.category.findMany({
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: true } } },
    });
    res.json({ items: items.map((c) => ({ ...c, productCount: c._count.products, _count: undefined })) });
  } catch (err) {
    next(err);
  }
});

router.post('/categories', validate(categorySchema), async (req, res, next) => {
  try {
    const v = req.valid;
    let slug = slugify(v.slug || v.name);
    if (await prisma.category.findUnique({ where: { slug } })) {
      slug = `${slug}-${Date.now().toString(36)}`;
    }
    const category = await prisma.category.create({
      data: {
        name: sanitizeText(v.name),
        slug,
        gender: v.gender,
        description: sanitizeMultiline(v.description),
        image: v.image,
        isActive: v.isActive,
        sortOrder: v.sortOrder,
      },
    });
    res.status(201).json({ category, message: 'دسته‌بندی ایجاد شد' });
  } catch (err) {
    next(err);
  }
});

router.put('/categories/:id', validate(categorySchema), async (req, res, next) => {
  try {
    const existing = await prisma.category.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFound('دسته‌بندی یافت نشد');
    const v = req.valid;
    const category = await prisma.category.update({
      where: { id: existing.id },
      data: {
        name: sanitizeText(v.name),
        gender: v.gender,
        description: sanitizeMultiline(v.description),
        image: v.image,
        isActive: v.isActive,
        sortOrder: v.sortOrder,
      },
    });
    res.json({ category, message: 'دسته‌بندی به‌روزرسانی شد' });
  } catch (err) {
    next(err);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { _count: { select: { products: true } } },
    });
    if (!category) throw notFound('دسته‌بندی یافت نشد');
    if (category._count.products > 0) throw conflict('این دسته‌بندی محصول دارد و قابل حذف نیست');
    await prisma.category.delete({ where: { id: category.id } });
    res.json({ message: 'دسته‌بندی حذف شد' });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── مدیریت سفارش‌ها ─────────────────────────

router.get('/orders', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 20;
    const status = String(req.query.status || '');
    const search = String(req.query.search || '').slice(0, 60);
    const where = {};
    if (status && status !== 'ALL') where.status = status;
    if (search) {
      where.OR = [
        { orderCode: { contains: search, mode: 'insensitive' } },
        { user: { name: { contains: search, mode: 'insensitive' } } },
        { user: { mobile: { contains: search } } },
      ];
    }
    const [items, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          user: { select: { name: true, mobile: true } },
          items: { select: { name: true, quantity: true } },
          payment: { select: { status: true, refId: true, isSandbox: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});

router.get('/orders/:id', async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: {
        items: true,
        payment: true,
        user: { select: { id: true, name: true, mobile: true, email: true } },
      },
    });
    if (!order) throw notFound('سفارش یافت نشد');
    res.json({ order });
  } catch (err) {
    next(err);
  }
});

const statusSchema = z.object({
  status: z.enum(['PENDING', 'PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED', 'CANCELLED', 'FAILED']),
});

/** تغییر وضعیت سفارش (با مدیریت موجودی هنگام لغو) */
router.patch('/orders/:id/status', validate(statusSchema), async (req, res, next) => {
  try {
    const order = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { items: true, payment: true },
    });
    if (!order) throw notFound('سفارش یافت نشد');
    const { status } = req.valid;

    if (status === 'CANCELLED' && !['CANCELLED'].includes(order.status)) {
      await cancelOrder(order);
      return res.json({ message: 'سفارش لغو شد و موجودی بازگردانده شد' });
    }

    const updated = await prisma.order.update({
      where: { id: order.id },
      data: { status, ...(status === 'PAID' && !order.paidAt ? { paidAt: new Date() } : {}) },
      include: { items: true, payment: true },
    });
    res.json({ order: updated, message: 'وضعیت سفارش به‌روزرسانی شد' });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── مدیریت کاربران ─────────────────────────

router.get('/users', async (req, res, next) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = 20;
    const search = String(req.query.search || '').slice(0, 60);
    const where = search
      ? {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { mobile: { contains: search } },
            { email: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {};
    const [items, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: {
          id: true,
          name: true,
          mobile: true,
          email: true,
          role: true,
          isActive: true,
          createdAt: true,
          _count: { select: { orders: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.user.count({ where }),
    ]);
    res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)) });
  } catch (err) {
    next(err);
  }
});

const userPatchSchema = z.object({
  role: z.enum(['CUSTOMER', 'ADMIN']).optional(),
  isActive: z.boolean().optional(),
});

router.patch('/users/:id', validate(userPatchSchema), async (req, res, next) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.params.id } });
    if (!user) throw notFound('کاربر یافت نشد');
    if (req.body.role === 'ADMIN' && user.id === req.user.id && req.valid.role !== 'ADMIN') {
      throw badRequest('امکان حذف دسترسی مدیر از حساب خودتان نیست');
    }
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: req.valid,
      select: { id: true, name: true, mobile: true, role: true, isActive: true },
    });
    res.json({ user: updated, message: 'کاربر به‌روزرسانی شد' });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── مدیریت کد تخفیف‌ها ─────────────────────────

const couponSchema = z.object({
  code: z.string().trim().min(3).max(40),
  type: z.enum(['PERCENT', 'AMOUNT']),
  value: z.coerce.number().int().min(1),
  minOrder: z.coerce.number().int().min(0).default(0),
  maxUses: z.coerce.number().int().min(1).nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  isActive: z.boolean().optional().default(true),
});

router.get('/coupons', async (_req, res, next) => {
  try {
    const items = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.post('/coupons', validate(couponSchema), async (req, res, next) => {
  try {
    const v = req.valid;
    if (v.type === 'PERCENT' && v.value > 100) throw badRequest('درصد تخفیف نمی‌تواند بیش از ۱۰۰ باشد');
    const code = v.code.toUpperCase().replace(/\s+/g, '');
    const coupon = await prisma.coupon.create({
      data: {
        code,
        type: v.type,
        value: v.value,
        minOrder: v.minOrder,
        maxUses: v.maxUses ?? null,
        expiresAt: v.expiresAt ? new Date(v.expiresAt) : null,
        isActive: v.isActive,
      },
    });
    res.status(201).json({ coupon, message: 'کد تخفیف ایجاد شد' });
  } catch (err) {
    if (err?.code === 'P2002') return next(conflict('این کد تخفیف قبلاً ثبت شده است'));
    next(err);
  }
});

router.put('/coupons/:id', validate(couponSchema), async (req, res, next) => {
  try {
    const existing = await prisma.coupon.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFound('کد تخفیف یافت نشد');
    const v = req.valid;
    if (v.type === 'PERCENT' && v.value > 100) throw badRequest('درصد تخفیف نمی‌تواند بیش از ۱۰۰ باشد');
    const coupon = await prisma.coupon.update({
      where: { id: existing.id },
      data: {
        code: v.code.toUpperCase().replace(/\s+/g, ''),
        type: v.type,
        value: v.value,
        minOrder: v.minOrder,
        maxUses: v.maxUses ?? null,
        expiresAt: v.expiresAt ? new Date(v.expiresAt) : null,
        isActive: v.isActive,
      },
    });
    res.json({ coupon, message: 'کد تخفیف به‌روزرسانی شد' });
  } catch (err) {
    next(err);
  }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    const existing = await prisma.coupon.findUnique({ where: { id: req.params.id } });
    if (!existing) throw notFound('کد تخفیف یافت نشد');
    await prisma.coupon.delete({ where: { id: existing.id } });
    res.json({ message: 'کد تخفیف حذف شد' });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── موجودی انبار ─────────────────────────

router.get('/inventory', async (_req, res, next) => {
  try {
    const items = await prisma.product.findMany({
      orderBy: { stock: 'asc' },
      select: {
        id: true,
        name: true,
        slug: true,
        stock: true,
        soldCount: true,
        price: true,
        discountPrice: true,
        images: true,
        isActive: true,
        category: { select: { name: true } },
      },
    });
    const totalValue = items.reduce((s, p) => s + p.stock * (p.discountPrice ?? p.price), 0);
    res.json({ items, totalValue });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── گزارش فروش ─────────────────────────

router.get('/reports', async (req, res, next) => {
  try {
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(Date.now() - 30 * 86400000);
    const to = req.query.to ? new Date(String(req.query.to)) : new Date();
    to.setHours(23, 59, 59, 999);

    const orders = await prisma.order.findMany({
      where: {
        createdAt: { gte: from, lte: to },
        status: { in: ['PAID', 'PROCESSING', 'SHIPPED', 'DELIVERED'] },
        isSample: false, // گزارش فروش فقط از سفارش‌های واقعی
      },
      include: { items: true },
    });

    const byDay = {};
    for (const o of orders) {
      const key = o.createdAt.toISOString().slice(0, 10);
      if (!byDay[key]) byDay[key] = { day: key, revenue: 0, count: 0 };
      byDay[key].revenue += o.total;
      byDay[key].count += 1;
    }

    const productSales = {};
    for (const o of orders) {
      for (const item of o.items) {
        productSales[item.name] = (productSales[item.name] || 0) + item.quantity;
      }
    }
    const topProducts = Object.entries(productSales)
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 10);

    res.json({
      from: from.toISOString(),
      to: to.toISOString(),
      totalRevenue: orders.reduce((s, o) => s + o.total, 0),
      totalDiscount: orders.reduce((s, o) => s + o.discount, 0),
      ordersCount: orders.length,
      avgOrder: orders.length ? Math.round(orders.reduce((s, o) => s + o.total, 0) / orders.length) : 0,
      byDay: Object.values(byDay).sort((a, b) => a.day.localeCompare(b.day)),
      topProducts,
    });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── پیام‌های تماس ─────────────────────────

router.get('/messages', async (_req, res, next) => {
  try {
    const items = await prisma.contactMessage.findMany({
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

router.patch('/messages/:id/read', async (req, res, next) => {
  try {
    await prisma.contactMessage.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    res.json({ message: 'خوانده شد' });
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── آپلود تصویر ─────────────────────────

const UPLOAD_DIR = path.join(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.jpg';
    cb(null, `${Date.now()}-${crypto.randomBytes(4).toString('hex')}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const ok = ['.jpg', '.jpeg', '.png', '.webp', '.gif'].includes(
      path.extname(file.originalname).toLowerCase()
    );
    if (!ok) return cb(badRequest('فقط فایل تصویری (jpg, png, webp, gif) مجاز است'));
    cb(null, true);
  },
});

router.post('/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ message: 'فایلی ارسال نشده است' });
  res.status(201).json({ url: `/uploads/${req.file.filename}`, message: 'تصویر آپلود شد' });
});

export default router;
