import type { ErrorCode, SearchHistoryItem, UserCard } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notBlocked } from '../access/access.service.js'

// 004 · Ҷустуҷӯ · Dev 1 · Abdullo

const searchLimit = 20

// GET /api/search/users · 004-AC1, 004-AC2, 004-AC4
// Профили пӯшида ҳам ёфт мешавад, вале танҳо ном ва аватараш.
export async function searchUsers(
  userId: string,
  text: string,
  saveToHistory = true,
): Promise<UserCard[]> {
  const open = notBlocked(userId)
  const exact = await prisma.user.findFirst({
    where: { username: text.toLowerCase(), ...open },
    select: userCard,
  })
  // PostgreSQL % ва _-ро чун шаблон мефаҳмад, барои ҳамин онҳоро безарар мекунем.
  const escapedText = text.replace(/[\\%_]/g, '\\$&')
  const exactNames = await prisma.user.findMany({
    where: {
      ...open,
      fullName: { equals: escapedText, mode: 'insensitive' },
      ...(exact && { id: { not: exact.id } }),
    },
    orderBy: { username: 'asc' },
    take: exact ? searchLimit - 1 : searchLimit,
    select: userCard,
  })
  const firstMatches = exact ? [exact, ...exactNames] : exactNames
  const contains = { contains: escapedText, mode: 'insensitive' } as const
  const matches = await prisma.user.findMany({
    where: {
      ...open,
      OR: [{ username: contains }, { fullName: contains }],
      id: { notIn: firstMatches.map((el) => el.id) },
    },
    orderBy: { username: 'asc' },
    take: searchLimit - firstMatches.length,
    select: userCard,
  })
  if (saveToHistory) {
    const createdAt = new Date()
    await prisma.searchHistory.upsert({
      where: { userId_query: { userId, query: text } },
      create: { userId, query: text, createdAt },
      update: { createdAt },
    })
  }
  return [...firstMatches, ...matches]
}

// GET /api/me/search-history · 004-AC4, 004-AC7
// Таърихи ҷустуҷӯи ман, навҳо дар боло.
export async function getSearchHistory(userId: string): Promise<SearchHistoryItem[]> {
  const history = await prisma.searchHistory.findMany({
    where: { userId },
    select: { id: true, query: true, createdAt: true },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
  })
  return history.map((el) => ({ ...el, createdAt: el.createdAt.toISOString() }))
}

// DELETE /api/me/search-history · 004-AC6, 004-AC7
// Ҳамаи таърихи худро нест мекунем.
export async function clearSearchHistory(userId: string): Promise<ErrorCode | undefined> {
  await prisma.searchHistory.deleteMany({ where: { userId } })
  return undefined
}

// DELETE /api/me/search-history/:searchId · 004-AC5, 004-AC7
// Як сабти худро нест мекунем. Аз бегона — NOT_FOUND.
export async function deleteSearch(
  userId: string,
  searchId: string,
): Promise<ErrorCode | undefined> {
  const { count } = await prisma.searchHistory.deleteMany({
    where: { id: searchId, userId },
  })
  return count ? undefined : 'NOT_FOUND'
}
