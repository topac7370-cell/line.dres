import { Router } from 'express';
import { z } from 'zod';
import prisma from '../db.js';
import { requireAuth } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/errors.js';

const router = Router();

const addressSchema = z.object({
  label: z.string().trim().max(30).optional().default(''),
  recipient: z.string().trim().min(2).max(100),
  mobile: z.string().trim().regex(/^09\d{9}$/, 'شماره موبایل معتبر نیست'),
  province: z.string().trim().min(2).max(60),
  city: z.string().trim().min(2).max(60),
  postalCode: z.string().trim().regex(/^\d{10}$/, 'کد پستی باید ۱۰ رقم باشد'),
  line: z.string().trim().min(10).max(400),
  isDefault: z.boolean().optional().default(false),
});

/** لیست آدرس‌های کاربر */
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const items = await prisma.address.findMany({
      where: { userId: req.user.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    res.json({ items });
  } catch (err) {
    next(err);
  }
});

/** افزودن آدرس جدید */
router.post('/', requireAuth, validate(addressSchema), async (req, res, next) => {
  try {
    const data = req.valid;
    const created = await prisma.$transaction(async (tx) => {
      if (data.isDefault) {
        await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
      }
      const count = await tx.address.count({ where: { userId: req.user.id } });
      return tx.address.create({
        data: { ...data, userId: req.user.id, isDefault: data.isDefault || count === 0 },
      });
    });
    res.status(201).json({ address: created, message: 'آدرس ذخیره شد' });
  } catch (err) {
    next(err);
  }
});

/** ویرایش آدرس */
router.put('/:id', requireAuth, validate(addressSchema), async (req, res, next) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) throw notFound('آدرس یافت نشد');

    const updated = await prisma.$transaction(async (tx) => {
      if (req.valid.isDefault) {
        await tx.address.updateMany({ where: { userId: req.user.id }, data: { isDefault: false } });
      }
      return tx.address.update({ where: { id: existing.id }, data: req.valid });
    });
    res.json({ address: updated, message: 'آدرس به‌روزرسانی شد' });
  } catch (err) {
    next(err);
  }
});

/** حذف آدرس */
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const existing = await prisma.address.findFirst({
      where: { id: req.params.id, userId: req.user.id },
    });
    if (!existing) throw notFound('آدرس یافت نشد');
    await prisma.address.delete({ where: { id: existing.id } });
    res.json({ message: 'آدرس حذف شد' });
  } catch (err) {
    next(err);
  }
});

export default router;
