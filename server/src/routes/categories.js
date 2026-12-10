import { Router } from 'express';
import prisma from '../db.js';

const router = Router();

/** لیست دسته‌بندی‌های فعال به‌همراه تعداد محصول */
router.get('/', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: { sortOrder: 'asc' },
      include: { _count: { select: { products: { where: { isActive: true } } } } },
    });
    res.json({
      items: categories.map((c) => ({
        id: c.id,
        name: c.name,
        slug: c.slug,
        gender: c.gender,
        description: c.description,
        image: c.image,
        productCount: c._count.products,
      })),
    });
  } catch (err) {
    next(err);
  }
});

export default router;
