import type { ErrorCode, Profile, ProfileSettings } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { canSeeContent, changePrivacy, notBlocked } from '../access/access.service.js'
import { checkMedia } from '../media/media.service.js'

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

// Профил ҳаст ва ман рӯйхатҳои онро дида метавонам? Блок бошад, гӯё профил нест.
export async function profileAccess(userId: string, username: string) {
  const owner = await prisma.user.findFirst({
    where: { username, ...notBlocked(userId) },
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
  // Ӯ маро блок кардааст — NOT_FOUND. Ман ӯро — профил бо тугмаи «Разблокировать».
  const owner = await prisma.user.findFirst({
    where: { username, bannedAt: null, blocks: { none: { blockedId: userId } } },
    select: {
      ...userCard,
      blockedBy: { where: { blockerId: userId }, select: { blockerId: true } },
      closeFriendOf: { where: { ownerId: userId }, select: { ownerId: true } },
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
  const { followers, following, _count, website, blockedBy, closeFriendOf, ...info } = owner
  const blocked = blockedBy.length > 0
  const allowed = !blocked && (await allowedContent(userId, owner))
  return {
    ...info,
    website: allowed ? website : null,
    isOwner: owner.id === userId,
    blocked,
    closeFriend: closeFriendOf.length > 0,
    canSeeContent: allowed,
    followState: followers[0]?.status ?? 'NONE',
    followsMe: following.length > 0,
    postCount: _count.posts,
    followerCount: _count.followers,
    followingCount: _count.following,
  }
}
