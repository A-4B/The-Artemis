import { PrismaClient } from '@prisma/client';

/**
 * Prisma singleton.
 *
 * Next.js re-evaluates modules on every hot reload in development, which would
 * otherwise leak a fresh connection pool per edit. Caching the client on
 * `globalThis` keeps exactly one pool per process.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

export const prisma: PrismaClient =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === 'production' ? ['error'] : ['error', 'warn'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;
