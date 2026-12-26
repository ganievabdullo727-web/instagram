import { randomUUID } from 'node:crypto'
import type { CreateStoryInput, ErrorCode, Story, StoryAuthor, UserCard } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notBlocked, visibleAuthor, visibleStory } from '../access/access.service.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { checkFile } from './check-file.js'

export function storyStart() {
  return new Date(Date.now() - 24 * 60 * 60 * 1000)
}

export function storyFields(userId: string) {
  return {
    author: { select: userCard },
    media: { select: { kind: true } },
    likes: { where: { userId }, select: { userId: true } },
    views: { where: { userId }, select: { userId: true } },
  }
}

export function storyData(item: {
  id: string
  author: UserCard
  mediaId: string
  media: { kind: string }
  createdAt: Date
  closeOnly: boolean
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
    closeOnly: item.closeOnly,
  }
}

export async function getStoryAuthors(userId: string): Promise<StoryAuthor[]> {
  const story = { createdAt: { gt: storyStart() }, ...visibleStory(userId) }
  const authors = await prisma.user.findMany({
    where: {
      ...notBlocked(userId),
      OR: [{ id: userId }, { followers: { some: { followerId: userId, status: 'ACCEPTED' } } }],
      stories: { some: story },
    },
    select: {
      ...userCard,
      stories: {
        where: { ...story, views: { none: { userId } } },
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
        where: { createdAt: { gt: storyStart() }, ...visibleStory(userId) },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        include: storyFields(userId),
      },
    },
  })
  if (!author) return 'NOT_FOUND'
  return author.stories.map((el) => storyData(el))
}

export async function createStory(
  userId: string,
  input: CreateStoryInput,
): Promise<Story | ErrorCode> {
  const code = await checkFile(userId, input.mediaId, 'STORY')
  if (code) return code
  try {
    const story = await prisma.story.create({
      data: { authorId: userId, mediaId: input.mediaId, closeOnly: input.closeOnly },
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
    // Файли истифоданашударо соҳибаш боз кушода метавонад. Линки кӯҳнаро ҳам мепӯшем.
    await tx.media.deleteMany({ where: { id: story.mediaId, ownerId: userId, purpose: 'STORY' } })
  })
}

export function activeStory(userId: string, storyId: string) {
  return {
    id: storyId,
    createdAt: { gt: storyStart() },
    ...visibleStory(userId),
  }
}

// Як Story: онро чат нишон медиҳад, вақте ба он ҷавоб навиштанд.
export async function getStory(userId: string, storyId: string): Promise<Story | ErrorCode> {
  const story = await prisma.story.findFirst({
    where: activeStory(userId, storyId),
    include: storyFields(userId),
  })
  return story ? storyData(story) : 'NOT_FOUND'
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
