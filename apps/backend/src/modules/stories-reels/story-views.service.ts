import type { ErrorCode, StoryPage, UserCardPage } from '@instagram/shared'
import { makeCursor, olderThan, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { activeStory, storyData, storyFields, storyStart } from './stories.service.js'

const pageSize = 20

export async function viewStory(userId: string, storyId: string): Promise<ErrorCode | undefined> {
  const story = await prisma.story.findFirst({
    where: activeStory(userId, storyId),
    select: { authorId: true },
  })
  if (!story) return 'NOT_FOUND'
  if (story.authorId === userId) return
  // Админ Story-ро дид — дар рӯйхати бинандагон намебарояд.
  const admin = await prisma.user.count({ where: { id: userId, role: 'ADMIN' } })
  if (admin > 0) return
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
    select: { createdAt: true, user: { select: userCard } },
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
    items: page.map((el) => storyData(el)),
    nextCursor: stories.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}
