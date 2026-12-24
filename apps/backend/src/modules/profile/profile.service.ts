import type { ErrorCode, GridPage, Profile, ProfileSettings, UserCardPage } from '@instagram/shared'

import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { canSeeContent, changePrivacy } from '../access/access.service.js'
import { checkMedia } from '../media/media.service.js'

const orderBy = [{ createdAt: 'desc' as const }, { id: 'desc' as const }]
const card = { id: true, username: true, fullName: true, avatarId: true } as const
const settingsFields = {
  username: true,
  fullName: true,
  avatarId: true,
  bio: true,
  website: true,
  isPrivate: true,
  gender: true,
} as const

// 002 · Профиль · Dev 1 · Abdullo

// Порядок работы и общие функции: docs/backend.md

// GET /api/me/profile · 002-AC1
// Данные своего профиля для формы настроек.
export async function getProfileSettings(userId: string): Promise<ProfileSettings | ErrorCode> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: settingsFields })
  return user ?? 'NOT_FOUND'
}

// PATCH /api/me/profile · 002-AC1, 002-AC2, 002-AC3
// Сохранить свой профиль. Владелец только из userId. Занятое имя — USERNAME_TAKEN. Аватар
// проверить через checkMedia. При смене isPrivate вызвать changePrivacy из access.
export async function updateProfile(
  userId: string,
  settings: ProfileSettings,
): Promise<ErrorCode | undefined> {
  const { avatarId, isPrivate, username, bio, website, fullName, gender } = settings
  const current = await prisma.user.findUnique({
    where: { id: userId },
    select: { avatarId: true, isPrivate: true },
  })
  if (!current) return 'NOT_FOUND'
  if (avatarId && avatarId !== current.avatarId) {
    const code = await checkMedia(userId, [avatarId], 'AVATAR')
    if (code) return code
  }
  try {
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { username, bio, website, fullName, gender, avatarId },
      })
      if (current.isPrivate !== isPrivate) await changePrivacy(tx, userId, isPrivate)
    })
  } catch (error) {
    if (typeof error !== 'object' || !error || !('code' in error) || error.code !== 'P2002')
      throw error
    const taken = await prisma.user.findUnique({ where: { username }, select: { id: true } })
    if (taken && taken.id !== userId) return 'USERNAME_TAKEN'
    return 'VALIDATION'
  }
}

async function allowedContent(
  userId: string,
  owner: { id: string; isPrivate: boolean; followers: { status: string }[] },
) {
  if (owner.id === userId || !owner.isPrivate) return true
  if (owner.followers[0]?.status !== 'ACCEPTED') return false
  return canSeeContent(userId, owner.id)
}

async function profileAccess(userId: string, username: string) {
  const owner = await prisma.user.findUnique({
    where: { username },
    select: {
      id: true,
      isPrivate: true,
      followers: { where: { followerId: userId }, select: { status: true } },
    },
  })
  if (!owner) return null
  return { id: owner.id, allowed: await allowedContent(userId, owner) }
}

// GET /api/profiles/:username · 002-AC4, 002-AC5, 002-AC6, 002-AC7
// Профиль по имени. До одобрения закрытый профиль отдаёт только аватар, имена, биографию и три
// счётчика: website равен null, canSeeContent равен false.
export async function getProfile(userId: string, username: string): Promise<Profile | ErrorCode> {
  const owner = await prisma.user.findUnique({
    where: { username },
    select: {
      ...card,
      bio: true,
      isPrivate: true,
      website: true,
      followers: { where: { followerId: userId }, select: { status: true } },
      following: { where: { ownerId: userId, status: 'ACCEPTED' }, select: { id: true } },
      _count: {
        select: {
          posts: { where: { archivedAt: null } },
          followers: { where: { status: 'ACCEPTED' } },
          following: { where: { status: 'ACCEPTED' } },
        },
      },
    },
  })
  if (!owner) return 'NOT_FOUND'
  const allowed = await allowedContent(userId, owner)
  const { followers, following, _count, website, ...info } = owner
  return {
    ...info,
    website: allowed ? website : null,
    isOwner: owner.id === userId,
    canSeeContent: allowed,
    followState: followers[0]?.status ?? 'NONE',
    followsMe: following.length > 0,
    postCount: _count.posts,
    followerCount: _count.followers,
    followingCount: _count.following,
  }
}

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
    where: { ownerId: access.id, status: 'ACCEPTED', ...olderThan(cursor) },
    orderBy,
    take: 21,
    select: { id: true, createdAt: true, follower: { select: card } },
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
    where: { followerId: access.id, status: 'ACCEPTED', ...olderThan(cursor) },
    orderBy,
    take: 21,
    select: { id: true, createdAt: true, owner: { select: card } },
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
