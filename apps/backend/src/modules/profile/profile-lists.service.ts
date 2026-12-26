import type { ErrorCode, GridPage, UserCardPage } from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notBlocked } from '../access/access.service.js'
import { profileAccess } from './profile.service.js'

const orderBy = [{ createdAt: 'desc' as const }, { id: 'desc' as const }]

// GET /api/profiles/:username/followers · 002-AC5, 002-AC6
// Одобренные подписчики. Нет доступа к профилю — FORBIDDEN.
export async function getFollowers(
  userId: string,
  username: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  const access = await profileAccess(userId, username)
  if (!access) return 'NOT_FOUND'
  if (!access.allowed) return 'FORBIDDEN'
  const rows = await prisma.follow.findMany({
    where: {
      ownerId: access.id,
      status: 'ACCEPTED',
      follower: notBlocked(userId),
      ...olderThan(cursor),
    },
    orderBy,
    take: 21,
    select: { id: true, createdAt: true, follower: { select: userCard } },
  })
  return {
    items: rows.slice(0, 20).map((el) => el.follower),
    nextCursor: rows.length > 20 ? makeCursor(rows[19]) : null,
  }
}

// GET /api/profiles/:username/following · 002-AC5, 002-AC6
// Одобренные подписки. Нет доступа к профилю — FORBIDDEN.
export async function getFollowing(
  userId: string,
  username: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  const access = await profileAccess(userId, username)
  if (!access) return 'NOT_FOUND'
  if (!access.allowed) return 'FORBIDDEN'
  const rows = await prisma.follow.findMany({
    where: {
      followerId: access.id,
      status: 'ACCEPTED',
      owner: notBlocked(userId),
      ...olderThan(cursor),
    },
    orderBy,
    take: 21,
    select: { id: true, createdAt: true, owner: { select: userCard } },
  })
  return {
    items: rows.slice(0, 20).map((el) => el.owner),
    nextCursor: rows.length > 20 ? makeCursor(rows[19]) : null,
  }
}

// GET /api/profiles/:username/posts · 002-AC7, 002-AC8
// Активные посты автора, новые сверху. Без архива. Нет доступа — FORBIDDEN.
export async function getProfilePosts(
  userId: string,
  username: string,
  cursor?: string,
): Promise<GridPage | ErrorCode> {
  const access = await profileAccess(userId, username)
  if (!access) return 'NOT_FOUND'
  if (!access.allowed) return 'FORBIDDEN'
  const rows = await prisma.post.findMany({
    where: { authorId: access.id, archivedAt: null, media: { some: {} }, ...olderThan(cursor) },
    orderBy,
    take: 21,
    select: {
      id: true,
      createdAt: true,
      _count: { select: { media: true } },
      media: {
        orderBy: { position: 'asc' },
        take: 1,
        select: { mediaId: true, media: { select: { kind: true } } },
      },
    },
  })
  const items: GridPage['items'] = []
  for (const row of rows.slice(0, 20)) {
    const first = row.media[0]
    if (!first || first.media.kind === 'AUDIO') continue
    items.push({
      id: row.id,
      type: 'POST',
      mediaId: first.mediaId,
      mediaKind: first.media.kind,
      mediaCount: row._count.media,
      createdAt: row.createdAt.toISOString(),
    })
  }
  return { items, nextCursor: rows.length > 20 ? makeCursor(rows[19]) : null }
}

// GET /api/profiles/:username/reels · 002-AC7, 002-AC8
// Reels автора, новые сверху. Нет доступа — FORBIDDEN.
export async function getProfileReels(
  userId: string,
  username: string,
  cursor?: string,
): Promise<GridPage | ErrorCode> {
  const access = await profileAccess(userId, username)
  if (!access) return 'NOT_FOUND'
  if (!access.allowed) return 'FORBIDDEN'
  const rows = await prisma.reel.findMany({
    where: { authorId: access.id, ...olderThan(cursor) },
    orderBy,
    take: 21,
    select: { id: true, createdAt: true, mediaId: true },
  })
  return {
    items: rows.slice(0, 20).map((el) => ({
      id: el.id,
      type: 'REEL',
      mediaId: el.mediaId,
      mediaKind: 'VIDEO',
      mediaCount: 1,
      createdAt: el.createdAt.toISOString(),
    })),
    nextCursor: rows.length > 20 ? makeCursor(rows[19]) : null,
  }
}
