import { randomUUID } from 'node:crypto'
import type { CreateReelInput, ErrorCode, Reel, ReelPage, UserCard } from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { getTags } from '../../lib/text.js'
import { userCard } from '../../lib/user-card.js'
import { visibleAuthor } from '../access/access.service.js'
import { notifyMentions } from '../notifications/mentions.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { checkFile } from './check-file.js'

const pageSize = 20

function reelFields(userId: string) {
  return {
    author: { select: userCard },
    saved: { where: { userId }, select: { userId: true } },
    likes: { where: { userId }, select: { userId: true } },
    _count: { select: { likes: true, comments: true } },
  }
}

function reelData(item: {
  id: string
  author: UserCard
  mediaId: string
  caption: string
  createdAt: Date
  likes: { userId: string }[]
  saved: { userId: string }[]
  _count: { likes: number; comments: number }
}): Reel {
  return {
    id: item.id,
    author: item.author,
    mediaId: item.mediaId,
    caption: item.caption,
    createdAt: item.createdAt.toISOString(),
    saved: item.saved.length > 0,
    liked: item.likes.length > 0,
    likeCount: item._count.likes,
    commentCount: item._count.comments,
  }
}

export async function getReels(userId: string, cursor?: string): Promise<ReelPage> {
  const reels = await prisma.reel.findMany({
    where: { author: visibleAuthor(userId), ...olderThan(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: reelFields(userId),
  })
  const page = reels.slice(0, pageSize)
  return {
    items: page.map((el) => reelData(el)),
    nextCursor: reels.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}

export async function createReel(
  userId: string,
  input: CreateReelInput,
): Promise<Reel | ErrorCode> {
  const code = await checkFile(userId, input.mediaId, 'REEL')
  if (code) return code
  try {
    const { mediaId, caption } = input
    const { reel, notices } = await prisma.$transaction(async (tx) => {
      const tags = { create: getTags(caption).map((el) => ({ tag: el })) }
      const reel = await tx.reel.create({
        data: { authorId: userId, mediaId, caption, tags },
        include: reelFields(userId),
      })
      const target = { reelId: reel.id }
      const mention = { actorId: userId, ownerId: userId, text: caption, target }
      return { reel, notices: await notifyMentions(tx, mention) }
    })
    for (const el of notices) sendEvent({ ...el, id: randomUUID(), targetId: reel.id })
    return reelData(reel)
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002')
      return 'NOT_FOUND'
    throw error
  }
}

export async function getReel(userId: string, reelId: string): Promise<Reel | ErrorCode> {
  const reel = await prisma.reel.findFirst({
    where: { id: reelId, author: visibleAuthor(userId) },
    include: reelFields(userId),
  })
  if (!reel) return 'NOT_FOUND'
  return reelData(reel)
}

export async function deleteReel(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  return prisma.$transaction(async (tx) => {
    const where = { id: reelId, authorId: userId }
    const reel = await tx.reel.findFirst({ where, select: { mediaId: true } })
    if (!reel) return 'NOT_FOUND'
    await tx.reel.deleteMany({ where })
    await tx.media.deleteMany({ where: { id: reel.mediaId, ownerId: userId, purpose: 'REEL' } })
  })
}

export async function setReelLike(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  const result = await prisma.$transaction(async (tx) => {
    const reel = await tx.reel.findFirst({
      where: { id: reelId, author: visibleAuthor(userId) },
      select: { authorId: true },
    })
    if (!reel) return 'NOT_FOUND'
    const { count } = await tx.reelLike.createMany({
      data: [{ userId, reelId }],
      skipDuplicates: true,
    })
    if (count === 0 || reel.authorId === userId) return
    const notice = {
      kind: 'REEL_LIKE' as const,
      actorId: userId,
      recipientId: reel.authorId,
      reelId,
    }
    await createNotification(tx, notice)
    return notice
  })
  if (result === 'NOT_FOUND') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: reelId })
}

export async function removeReelLike(
  userId: string,
  reelId: string,
): Promise<ErrorCode | undefined> {
  const reel = await prisma.reel.findFirst({
    where: { id: reelId, author: visibleAuthor(userId) },
    select: { id: true },
  })
  if (!reel) return 'NOT_FOUND'
  await prisma.reelLike.deleteMany({
    where: { userId, reelId, reel: { author: visibleAuthor(userId) } },
  })
}
