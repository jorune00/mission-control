import { PrismaClient } from '@prisma/client';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import path from 'node:path';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

function sqliteFileFromDatabaseUrl(url: string | undefined): string {
  // Expected: file:./data/mission-control.db
  const u = (url ?? 'file:./data/mission-control.db').trim();
  if (!u.startsWith('file:')) return path.resolve(process.cwd(), 'data', 'mission-control.db');
  const p = u.slice('file:'.length);
  // If relative, resolve from project root (process.cwd())
  return path.resolve(process.cwd(), p);
}

export const prisma =
  globalForPrisma.prisma ??
  (() => {
    const file = sqliteFileFromDatabaseUrl(process.env.DATABASE_URL);
    const adapter = new PrismaBetterSqlite3({ url: file });
    return new PrismaClient({ adapter });
  })();

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
