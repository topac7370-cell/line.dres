import 'dotenv/config';
import { defineConfig, env } from '@prisma/config';

/**
 * پیکربندی Prisma ORM
 * اتصال دیتابیس و مسیر مهاجرت‌ها از اینجا خوانده می‌شود.
 */
export default defineConfig({
  schema: 'prisma/schema.prisma',
  datasource: {
    url: env('DATABASE_URL'),
  },
  migrations: {
    path: 'prisma/migrations',
    seed: 'node prisma/seed.js',
  },
});
