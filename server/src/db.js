/**
 * اتصال به دیتابیس با Prisma + آداپتور PostgreSQL
 */
import { PrismaClient } from './generated/index.js';
import { PrismaPg } from '@prisma/adapter-pg';
import env from './config.js';

const adapter = new PrismaPg(env.DATABASE_URL);

const prisma = new PrismaClient({ adapter });

export default prisma;
