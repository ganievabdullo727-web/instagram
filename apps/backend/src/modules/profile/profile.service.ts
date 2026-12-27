import type { ErrorCode, Profile, ProfileSettings } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { canSeeContent, changePrivacy, notBlocked, notHidden } from '../access/access.service.js'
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

// 002 · Профил · Dev 1 · Abdullo

// GET /api/me/profile · 002-AC1
// Профили худам барои формаи танзим.
export async function getProfileSettings(userId: string): Promise<ProfileSettings | ErrorCode> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: settingsFields })
  return user ?? 'NOT_FOUND'
}

// PATCH /api/me/profile · 002-AC1, 002-AC2, 002-AC3
// Профили худро нигоҳ медорем. Соҳиб танҳо аз userId. Номи банд — USERNAME_TAKEN. Аватарро
// checkMedia месанҷад. isPrivate иваз шавад, changePrivacy кор мекунад.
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
// Профил аз рӯи ном. То қабул шудан профили пӯшида танҳо аватар, ном, био ва се шумораро
// медиҳад: website null, canSeeContent false.
export async function getProfile(userId: string, username: string): Promise<Profile | ErrorCode> {
  // Ӯ маро блок кардааст — NOT_FOUND. Ман ӯро — профил бо тугмаи «Разблокировать».
  const owner = await prisma.user.findFirst({
    where: {
      username,
      bannedAt: null,
      blocks: { none: { blockedId: userId } },
      ...notHidden(userId),
    },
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
