import { PrismaClient } from '@prisma/client'

const globalForPrisma = global as unknown as { prisma: PrismaClient }

export const prisma =
  globalForPrisma.prisma ||
  new PrismaClient({
    // 스크립트(scripts/*.ts)는 PRISMA_QUIET=1 로 쿼리 로그를 끈다
    log: process.env.PRISMA_QUIET ? [] : ['query'],
  })

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma

