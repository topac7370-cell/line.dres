import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound, badRequest, conflict } from '../utils/errors.js';
import { sanitizeMultiline, sanitizeText } from '../utils/sanitize.js';

const router = Router();

const SORTS = {
  newest: { createdAt: 'desc' },
  'price-asc': { price: 'asc' },
  'price-desc': { price: 'desc' },
  bestseller: { soldCount: 'desc' },
  rating: { avgRating: 'desc' },
};

const listQuery = z.object({
  search: z.string().max(100).optional(),
  category: z.string().max(60).optional(),
  gender: z.enum(['WOMEN', 'MEN', 'UNISEX']).optional(),
  brand: z.string().max(200).optional(),
  size: z.string().max(100).optional(),
  color: z.string().max(200).optional(),
  minPrice: z.coerce.number().min(0).optional(),
  maxPrice: z.coerce.number().min(0).optional(),
  sort: z.enum(Object.keys(SORTS)).default('newest'),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(12),
  featured: z.coerce.boolean().optional(),
  inStock: z.coerce.boolean().optional(),
});

/** ساخت شرط فیلترها */
function buildFilter(q) {
  const where = { isActive: true };
  if (q.category) where.category = { slug: q.category };
  if (q.gender) where.category = { ...(where.category || {}), gender: q.gender };
  if (q.brand) {
    const brands = q.brand.split(',').map((s) => s.trim()).filter(Boolean);
    if (brands.length) where.brand = { in: brands };
  }
  if (q.size) {
    const sizes = q.size.split(',').map((s) => s.trim()).filter(Boolean);
    if (sizes.length) where.sizes = { hasSome: sizes };
  }
  if (q.color) {
    const colors = q.color.split(',').map((s) => s.trim()).filter(Boolean);
    if (colors.length) where.colors = { hasSome: colors };
  }
  if (q.minPrice !== undefined || q.maxPrice !== undefined) {
    where.price = {};
    if (q.minPrice !== undefined) where.price.gte = q.minPrice;
    if (q.maxPrice !== undefined) where.price.lte = q.maxPrice;
  }
  if (q.search) {
    where.OR = [
      { name: { contains: q.search, mode: 'insensitive' } },
      { brand: { contains: q.search, mode: 'insensitive' } },
      { description: { contains: q.search, mode: 'insensitive' } },
    ];
  }
  if (q.featured) where.isFeatured = true;
  if (q.inStock) where.stock = { gt: 0 };
  return where;
}

const productCard = {
  id: true,
  name: true,
  slug: true,
  brand: true,
  price: true,
  discountPrice: true,
  images: true,
  sizes: true,
  colors: true,
  stock: true,
  isFeatured: true,
  soldCount: true,
  avgRating: true,
  reviewCount: true,
  createdAt: true,
  category: { select: { name: true, slug: true, gender: true } },
};

/** لیست محصولات با جستجو و فیلتر و صفحه‌بندی */
router.get('/', async (req, res, next) => {
  try {
    const q = listQuery.parse(req.query);
    const where = buildFilter(q);
    const [items, total] = await Promise.all([
      prisma.product.findMany({
        where,
        select: productCard,
        orderBy: SORTS[q.sort],
        skip: (q.page - 1) * q.limit,
        take: q.limit,
      }),
      prisma.product.count({ where }),
    ]);
    res.json({
      items,
      total,
      page: q.page,
      pages: Math.max(1, Math.ceil(total / q.limit)),
    });
  } catch (err) {
    next(err);
  }
});

/** مقادیر فیلتربندی (برند، سایز، رنگ، بازه قیمت) */
router.get('/facets', async (req, res, next) => {
  try {
    const where = buildFilter({
      category: req.query.category,
      gender: req.query.gender,
    });
    const [brands, sizes, colors, agg] = await Promise.all([
      prisma.product.findMany({ where, distinct: ['brand'], select: { brand: true } }),
      prisma.product.findMany({ where, select: { sizes: true } }),
      prisma.product.findMany({ where, select: { colors: true } }),
      prisma.product.aggregate({ where, _min: { price: true }, _max: { price: true } }),
    ]);
    const sizeSet = new Set();
    sizes.forEach((p) => p.sizes.forEach((s) => sizeSet.add(s)));
    const colorSet = new Set();
    colors.forEach((p) => p.colors.forEach((c) => colorSet.add(c)));

    res.json({
      brands: brands.map((b) => b.brand).filter(Boolean).sort((a, b) => a.localeCompare(b, 'fa')),
      sizes: [...sizeSet],
      colors: [...colorSet].sort((a, b) => a.localeCompare(b, 'fa')),
      price: { min: agg._min.price ?? 0, max: agg._max.price ?? 0 },
    });
  } catch (err) {
    next(err);
  }
});

const reviewSchema = z.object({
  rating: z.coerce.number().int().min(1, 'امتیاز باید بین ۱ تا ۵ باشد').max(5, 'امتیاز باید بین ۱ تا ۵ باشد'),
  comment: z.string().max(1000, 'نظر بیش از حد طولانی است').optional().default(''),
});

/** جزئیات محصول + نظرات + پیشنهادهای مرتبط */
router.get('/:slug', optionalAuth, async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({
      where: { slug: req.params.slug },
      include: {
        category: { select: { name: true, slug: true, gender: true } },
        reviews: {
          orderBy: { createdAt: 'desc' },
          include: { user: { select: { name: true } } },
        },
      },
    });
    if (!product || !product.isActive) throw notFound('محصول یافت نشد');

    const related = await prisma.product.findMany({
      where: { categoryId: product.categoryId, id: { not: product.id }, isActive: true },
      select: productCard,
      orderBy: { soldCount: 'desc' },
      take: 4,
    });

    let inWishlist = false;
    if (req.user) {
      inWishlist = !!(await prisma.wishlist.findUnique({
        where: { userId_productId: { userId: req.user.id, productId: product.id } },
      }));
    }

    res.json({ product, related, inWishlist });
  } catch (err) {
    next(err);
  }
});

/** ثبت نظر و امتیاز (نیازمند ورود) */
router.post('/:id/reviews', requireAuth, validate(reviewSchema), async (req, res, next) => {
  try {
    const { rating, comment } = req.valid;
    const product = await prisma.product.findUnique({ where: { id: req.params.id } });
    if (!product) throw notFound('محصول یافت نشد');

    const existing = await prisma.review.findUnique({
      where: { productId_userId: { productId: product.id, userId: req.user.id } },
    });
    if (existing) throw conflict('شما قبلاً برای این محصول نظر ثبت کرده‌اید');

    await prisma.review.create({
      data: {
        productId: product.id,
        userId: req.user.id,
        rating,
        comment: sanitizeMultiline(comment).slice(0, 1000),
      },
    });

    // به‌روزرسانی میانگین امتیاز
    const agg = await prisma.review.aggregate({
      where: { productId: product.id },
      _avg: { rating: true },
      _count: true,
    });
    await prisma.product.update({
      where: { id: product.id },
      data: { avgRating: agg._avg.rating ?? 0, reviewCount: agg._count },
    });

    res.status(201).json({ message: 'نظر شما ثبت شد' });
  } catch (err) {
    next(err);
  }
});

export default router;
