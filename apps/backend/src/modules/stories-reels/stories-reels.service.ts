import type {
  CreateReelInput,
  CreateStoryInput,
  ErrorCode,
  Reel,
  ReelPage,
  Story,
  StoryAuthor,
  StoryPage,
  UserCard,
  UserCardPage,
} from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { makeCursor, olderThan, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'
import { checkMedia, maxPhotoSize, maxSeconds, maxVideoSize } from '../media/media.service.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'

const pageSize = 20
const userFields = { id: true, username: true, fullName: true, avatarId: true }

function storyStart() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000)
}

async function checkFile(
  userId: string,
  mediaId: string,
  purpose: 'STORY' | 'REEL',
): Promise<ErrorCode | undefined> {
  const code = await checkMedia(userId, [mediaId], purpose)
  if (code) return code
  const file = await prisma.media.findFirst({
    where: { id: mediaId, ownerId: userId, purpose },
    select: { kind: true, size: true, duration: true },
  })
  if (!file) return 'NOT_FOUND'
  if (file.kind === 'IMAGE' && purpose === 'STORY') {
    if (file.size > maxPhotoSize) return 'FILE_TOO_LARGE'
    return
  }
  if (file.kind !== 'VIDEO' || !file.duration || file.duration < 0) return 'FILE_TYPE'
  if (file.size > maxVideoSize) return 'FILE_TOO_LARGE'
  if (file.duration > maxSeconds[purpose] * 1000) return 'FILE_TOO_LONG'
}

function storyFields(userId: string) {
  return {
    author: { select: userFields },
    media: { select: { kind: true } },
    likes: { where: { userId }, select: { userId: true } },
    views: { where: { userId }, select: { userId: true } },
  }
}

function storyData(item: {
  id: string
  author: UserCard
  mediaId: string
  media: { kind: string }
  createdAt: Date
  likes: { userId: string }[]
  views: { userId: string }[]
}): Story {
  return {
    id: item.id,
    author: item.author,
    mediaId: item.mediaId,
    mediaKind: item.media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
    createdAt: item.createdAt.toISOString(),
    liked: item.likes.length > 0,
    seen: item.views.length > 0,
  }
}

export async function getStoryAuthors(userId: string): Promise<StoryAuthor[]> {
  const createdAt = { gt: storyStart() }
  const authors = await prisma.user.findMany({
    where: {
      OR: [{ id: userId }, { followers: { some: { followerId: userId, status: 'ACCEPTED' } } }],
      stories: { some: { createdAt } },
    },
    select: {
      ...userFields,
      stories: {
        where: { createdAt, views: { none: { userId } } },
        take: 1,
        select: { id: true },
      },
    },
    orderBy: { username: 'asc' },
  })
  return authors.map((el) => {
    const { stories, ...user } = el
    return { user, hasUnseen: user.id !== userId && stories.length > 0 }
  })
}

export async function getUserStories(
  userId: string,
  username: string,
): Promise<Story[] | ErrorCode> {
  const author = await prisma.user.findFirst({
    where: { username, ...visibleAuthor(userId) },
    select: {
      stories: {
        where: { createdAt: { gt: storyStart() } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: storyFields(userId),
      },
    },
  })
  if (!author) return 'NOT_FOUND'
  return author.stories.map(storyData)
}

export async function createStory(
  userId: string,
  input: CreateStoryInput,
): Promise<Story | ErrorCode> {
  const code = await checkFile(userId, input.mediaId, 'STORY')
  if (code) return code
  try {
    const story = await prisma.story.create({
      data: { authorId: userId, mediaId: input.mediaId },
      include: storyFields(userId),
    })
    return storyData(story)
  } catch (error) {
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002')
      return 'NOT_FOUND'
    throw error
  }
}

export async function deleteStory(userId: string, storyId: string): Promise<ErrorCode | undefined> {
  return prisma.$transaction(async (tx) => {
    const where = { id: storyId, authorId: userId }
    const story = await tx.story.findFirst({ where, select: { mediaId: true } })
    if (!story) return 'NOT_FOUND'
    await tx.story.deleteMany({ where })
    // 013 отдаёт владельцу непривязанный файл. Закрываем и старую ссылку.
    await tx.media.deleteMany({ where: { id: story.mediaId, ownerId: userId, purpose: 'STORY' } })
  })
}

function activeStory(userId: string, storyId: string) {
  return {
    id: storyId,
    createdAt: { gt: storyStart() },
    author: visibleAuthor(userId),
  }
}

export async function setStoryLike(
  userId: string,
  storyId: string,
): Promise<ErrorCode | undefined> {
  const result = await prisma.$transaction(async (tx) => {
    const story = await tx.story.findFirst({
      where: activeStory(userId, storyId),
      select: { authorId: true },
    })
    if (!story) return 'NOT_FOUND'
    const { count } = await tx.storyLike.createMany({
      data: [{ userId, storyId }],
      skipDuplicates: true,
    })
    if (count === 0 || story.authorId === userId) return
    const notice = {
      kind: 'STORY_LIKE' as const,
      actorId: userId,
      recipientId: story.authorId,
      storyId,
    }
    await createNotification(tx, notice)
    return notice
  })
  if (result === 'NOT_FOUND') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: storyId })
}

export async function removeStoryLike(
  userId: string,
  storyId: string,
): Promise<ErrorCode | undefined> {
  const story = await prisma.story.findFirst({
    where: activeStory(userId, storyId),
    select: { id: true },
  })
  if (!story) return 'NOT_FOUND'
  await prisma.storyLike.deleteMany({
    where: { userId, storyId, story: activeStory(userId, storyId) },
  })
}

export async function viewStory(userId: string, storyId: string): Promise<ErrorCode | undefined> {
  const story = await prisma.story.findFirst({
    where: activeStory(userId, storyId),
    select: { authorId: true },
  })
  if (!story) return 'NOT_FOUND'
  if (story.authorId === userId) return
  await prisma.storyView.createMany({ data: [{ userId, storyId }], skipDuplicates: true })
}

export async function getStoryViewers(
  userId: string,
  storyId: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  const story = await prisma.story.findFirst({
    where: { id: storyId, authorId: userId },
    select: { id: true },
  })
  if (!story) return 'NOT_FOUND'
  const last = cursor ? readCursor(cursor) : null
  const views = await prisma.storyView.findMany({
    where: {
      storyId,
      story: { authorId: userId },
      ...(last && {
        OR: [
          { createdAt: { lt: last.createdAt } },
          { createdAt: last.createdAt, userId: { lt: last.id } },
        ],
      }),
    },
    orderBy: [{ createdAt: 'desc' }, { userId: 'desc' }],
    take: pageSize + 1,
    select: { createdAt: true, user: { select: userFields } },
  })
  const page = views.slice(0, pageSize)
  const end = page[page.length - 1]
  return {
    items: page.map((el) => el.user),
    nextCursor:
      views.length > pageSize ? makeCursor({ createdAt: end.createdAt, id: end.user.id }) : null,
  }
}

export async function getStoryArchive(userId: string, cursor?: string): Promise<StoryPage> {
  const stories = await prisma.story.findMany({
    where: { authorId: userId, createdAt: { lte: storyStart() }, ...olderThan(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: storyFields(userId),
  })
  const page = stories.slice(0, pageSize)
  return {
    items: page.map(storyData),
    nextCursor: stories.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}

function reelFields(userId: string) {
  return {
    author: { select: userFields },
    saved: { where: { userId }, select: { userId: true } },
    likes: { where: { userId }, select: { userId: true } },
    _count: { select: { likes: true } },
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
  _count: { likes: number }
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
    items: page.map(reelData),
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
    const reel = await prisma.reel.create({
      data: { authorId: userId, mediaId: input.mediaId, caption: input.caption },
      include: reelFields(userId),
    })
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
