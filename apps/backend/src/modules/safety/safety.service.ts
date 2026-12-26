import type { ErrorCode, ReportInput, UserCard } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notBlocked, visibleAuthor, visibleStory } from '../access/access.service.js'
import { visibleComment } from '../comments/comments.data.js'

// Блок: обунаи ҳарду тараф канда мешавад ва онҳо якдигарро дигар намебинанд.
export async function blockUser(userId: string, blockedId: string): Promise<ErrorCode | undefined> {
  if (userId === blockedId) return 'VALIDATION'
  const user = await prisma.user.count({ where: { id: blockedId } })
  if (user === 0) return 'NOT_FOUND'
  await prisma.$transaction(async (tx) => {
    await tx.block.createMany({
      data: [{ blockerId: userId, blockedId }],
      skipDuplicates: true,
    })
    await tx.follow.deleteMany({
      where: {
        OR: [
          { followerId: userId, ownerId: blockedId },
          { followerId: blockedId, ownerId: userId },
        ],
      },
    })
    await tx.closeFriend.deleteMany({
      where: {
        OR: [
          { ownerId: userId, friendId: blockedId },
          { ownerId: blockedId, friendId: userId },
        ],
      },
    })
  })
}

export async function unblockUser(userId: string, blockedId: string) {
  await prisma.block.deleteMany({ where: { blockerId: userId, blockedId } })
}

export async function getBlocked(userId: string): Promise<UserCard[]> {
  const rows = await prisma.block.findMany({
    where: { blockerId: userId },
    orderBy: { createdAt: 'desc' },
    select: { blocked: { select: userCard } },
  })
  return rows.map((el) => el.blocked)
}

// Дӯстони наздик: ин рӯйхатро танҳо худам мебинам.
export async function getCloseFriends(userId: string): Promise<UserCard[]> {
  const rows = await prisma.closeFriend.findMany({
    where: { ownerId: userId, friend: notBlocked(userId) },
    orderBy: { friend: { username: 'asc' } },
    select: { friend: { select: userCard } },
  })
  return rows.map((el) => el.friend)
}

export async function addCloseFriend(
  userId: string,
  friendId: string,
): Promise<ErrorCode | undefined> {
  if (userId === friendId) return 'VALIDATION'
  const friend = await prisma.user.count({ where: { id: friendId, ...notBlocked(userId) } })
  if (friend === 0) return 'NOT_FOUND'
  await prisma.closeFriend.createMany({
    data: [{ ownerId: userId, friendId }],
    skipDuplicates: true,
  })
}

export async function removeCloseFriend(userId: string, friendId: string) {
  await prisma.closeFriend.deleteMany({ where: { ownerId: userId, friendId } })
}

// Аз кӣ шикоят мекунем: соҳиби пост, Reel, Story, комментарий ё худи профил.
async function findOwner(userId: string, { type, id }: ReportInput) {
  const author = visibleAuthor(userId)
  const select = { authorId: true }
  if (type === 'USER') {
    const user = await prisma.user.findUnique({ where: { id }, select: { id: true } })
    return user?.id
  }
  if (type === 'POST') {
    return (await prisma.post.findFirst({ where: { id, author }, select }))?.authorId
  }
  if (type === 'REEL') {
    return (await prisma.reel.findFirst({ where: { id, author }, select }))?.authorId
  }
  if (type === 'STORY') {
    return (await prisma.story.findFirst({ where: { id, ...visibleStory(userId) }, select }))
      ?.authorId
  }
  return (await prisma.comment.findFirst({ where: { id, ...visibleComment(userId) }, select }))
    ?.authorId
}

// Жалоба ба админ меравад. Жалобаи якхелаи ҳоло кушодаро бори дуюм намесозем.
export async function createReport(
  userId: string,
  input: ReportInput,
): Promise<ErrorCode | undefined> {
  const { type, id, reason, text } = input
  const ownerId = await findOwner(userId, input)
  if (!ownerId) return 'NOT_FOUND'
  if (ownerId === userId) return 'VALIDATION'

  const target = {
    reporterId: userId,
    userId: ownerId,
    postId: type === 'POST' ? id : null,
    reelId: type === 'REEL' ? id : null,
    storyId: type === 'STORY' ? id : null,
    commentId: type === 'COMMENT' ? id : null,
  }
  const same = await prisma.report.count({ where: { ...target, closedAt: null } })
  if (same > 0) return
  await prisma.report.create({ data: { ...target, reason, text } })
}
