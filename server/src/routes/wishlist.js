import { Router } from 'express';
import prisma from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { notFound } from '../utils/errors.js';

const router = Router();

const productSelect = {
  id: true,
  name: true,
  slug: true,
  brand: true,
  price: true,
  discountPrice: true,
  images: true,
  stock: true,
  avgRating: true,
  reviewCount: true,
  isActive: true,
};

/** لیست علاقه‌مندی‌های کاربر */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const items = await prisma.wishlist.findMany({
      where: { userId: req.user.id },
      orderBy: { createdAt: 'desc' },
      include: { product: { select: productSelect } },
    });
    res.json({ items: items.map((w) => ({ id: w.id, createdAt: w.createdAt, product: w.product })) });
  } catch (err) {
    next(err);
  }
});

/** افزودن/حذف از علاقه‌مندی (toggle) */
router.post('/:productId', requireAuth, async (req, res, next) => {
  try {
    const product = await prisma.product.findUnique({ where: { id: req.params.productId } });
    if (!product) throw notFound('محصول یافت نشد');

    const existing = await prisma.wishlist.findUnique({
      where: { userId_productId: { userId: req.user.id, productId: product.id } },
    });
    if (existing) {
      await prisma.wishlist.delete({ where: { id: existing.id } });
      return res.json({ inWishlist: false, message: 'از علاقه‌مندی‌ها حذف شد' });
    }
    await prisma.wishlist.create({ data: { userId: req.user.id, productId: product.id } });
    res.json({ inWishlist: true, message: 'به علاقه‌مندی‌ها اضافه شد' });
  } catch (err) {
    next(err);
  }
});

/** حذف صریح از علاقه‌مندی */
router.delete('/:productId', requireAuth, async (req, res, next) => {
  try {
    await prisma.wishlist.deleteMany({
      where: { userId: req.user.id, productId: req.params.productId },
    });
    res.json({ message: 'حذف شد' });
  } catch (err) {
    next(err);
  }
});

export default router;
