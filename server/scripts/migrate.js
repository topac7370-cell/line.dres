/**
 * اعمال مهاجرت‌های دیتابیس بدون نیاز به دانلود موتور Prisma
 *
 * همین فایل‌های SQL داخل prisma/migrations را اعمال می‌کند و وضعیت آن‌ها را
 * در جدول _prisma_migrations (همان جدول خود Prisma) ثبت می‌کند؛ یعنی با
 * `npx prisma migrate deploy` هم سازگار است.
 *
 * استفاده:
 *   node scripts/migrate.js            → اعمال مهاجرت‌های جدید
 *   node scripts/migrate.js --reset    → حذف کامل دیتابیس و اعمال دوباره
 */
import 'dotenv/config';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MIGRATIONS_DIR = path.join(__dirname, '..', 'prisma', 'migrations');
const RESET = process.argv.includes('--reset');

if (!process.env.DATABASE_URL) {
  console.error('❌ متغیر DATABASE_URL تنظیم نشده است. فایل .env را بسازید.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 1 });

function sha256(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

async function ensureMigrationsTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      id                  VARCHAR(36) PRIMARY KEY NOT NULL,
      checksum            VARCHAR(64) NOT NULL,
      finished_at         TIMESTAMPTZ,
      migration_name      VARCHAR(256) NOT NULL,
      logs                TEXT,
      rolled_back_at      TIMESTAMPTZ,
      started_at          TIMESTAMPTZ NOT NULL DEFAULT now(),
      applied_steps_count INTEGER NOT NULL DEFAULT 0
    );
  `);
}

async function resetDatabase(client) {
  console.log('⚠️  در حال حذف کامل اسکیمای دیتابیس ...');
  await client.query('DROP SCHEMA IF EXISTS public CASCADE;');
  await client.query('CREATE SCHEMA public;');
  console.log('✅ اسکیمای دیتابیس پاک شد.');
}

function listMigrations() {
  if (!fs.existsSync(MIGRATIONS_DIR)) return [];
  return fs
    .readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
}

async function main() {
  const client = await pool.connect();
  try {
    await ensureMigrationsTable(client);
    if (RESET) await resetDatabase(client);

    const dirs = listMigrations();
    if (dirs.length === 0) {
      console.log('مهاجرتی پیدا نشد.');
      return;
    }

    for (const name of dirs) {
      const file = path.join(MIGRATIONS_DIR, name, 'migration.sql');
      if (!fs.existsSync(file)) continue;
      const sql = fs.readFileSync(file, 'utf8');
      const checksum = sha256(sql);

      const { rows } = await client.query(
        'SELECT checksum FROM "_prisma_migrations" WHERE migration_name = $1 AND rolled_back_at IS NULL',
        [name]
      );

      if (rows.length > 0) {
        if (rows[0].checksum !== checksum) {
          console.warn(`⚠️  هش مهاجرت «${name}» با فایل فعلی مطابقت ندارد (نادیده گرفته شد).`);
        }
        continue;
      }

      console.log(`→ در حال اعمال مهاجرت: ${name}`);
      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query(
          `INSERT INTO "_prisma_migrations" (id, checksum, finished_at, migration_name, started_at, applied_steps_count)
           VALUES ($1, $2, now(), $3, now(), 1)`,
          [crypto.randomUUID(), checksum, name]
        );
        await client.query('COMMIT');
        console.log(`  ✅ اعمال شد.`);
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      }
    }
    console.log('🎉 همه مهاجرت‌ها با موفقیت اعمال شدند.');
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('❌ خطا در اجرای مهاجرت:', err.message);
  process.exit(1);
});
