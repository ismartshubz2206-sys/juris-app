import { PrismaClient } from '@prisma/client'

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined
}

/**
 * Lazily-constructed Prisma client (transparent proxy).
 *
 * - Construction is deferred until the first query, so builds (local or on
 *   Vercel) never require a reachable database.
 * - In production only errors are logged — query logging is disabled so the
 *   private contents of conversations and notes never reach server logs.
 */
export const db: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    if (!globalForPrisma.prisma) {
      globalForPrisma.prisma = new PrismaClient({
        log: process.env.NODE_ENV === 'production' ? ['error'] : ['query', 'error'],
      })
    }
    const instance = globalForPrisma.prisma
    const value = (instance as unknown as Record<string | symbol, unknown>)[prop]
    return typeof value === 'function'
      ? (value as (...args: unknown[]) => unknown).bind(instance)
      : value
  },
})