import { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'
import { notBlocked, visibleAuthor, visibleStory } from '../access/access.service.js'
import { getMediaFile } from '../media/media.service.js'

const userFields = { id: true, username: true, fullName: true, avatarId: true } as const
const noteFields = { text: true, expiresAt: true, user: { select: userFields } } as const
const storyFields = {
  id: true,
  mediaId: true,
  createdAt: true,
  media: { select: { kind: true } },
} as const satisfies Prisma.StorySelect
const highlightFields = {
  id: true,
  title: true,
  stories: {
    orderBy: { position: 'asc' },
    select: { story: { select: storyFields } },
  },
} as const satisfies Prisma.PreviewHighlightSelect

function storyCard({
  id,
  mediaId,
  createdAt,
  media,
}: Prisma.StoryGetPayload<{ select: typeof storyFields }>) {
  return { id, mediaId, createdAt, mediaKind: media.kind }
}

function highlightCard({
  id,
  title,
  stories,
}: Prisma.PreviewHighlightGetPayload<{ select: typeof highlightFields }>) {
  return { id, title, stories: stories.map((el) => storyCard(el.story)) }
}

export async function getNotes(userId: string) {
  const expiresAt = { gt: new Date() }
  const own = await prisma.previewNote.findUnique({
    where: { userId, expiresAt },
    select: noteFields,
  })
  const items = await prisma.previewNote.findMany({
    where: {
      expiresAt,
      user: {
        followers: { some: { status: 'ACCEPTED', followerId: userId } },
        following: { some: { status: 'ACCEPTED', ownerId: userId } },
      },
    },
    orderBy: [{ expiresAt: 'desc' }, { userId: 'asc' }],
    take: 15,
    select: noteFields,
  })
  return { own, items }
}

export async function saveNote(userId: string, text: string) {
  const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000)
  return prisma.previewNote.upsert({
    where: { userId },
    create: { userId, text, expiresAt },
    update: { text, expiresAt },
    select: noteFields,
  })
}

export async function deleteNote(userId: string) {
  await prisma.previewNote.deleteMany({ where: { userId } })
}

export async function getHighlights(userId: string, username: string) {
  const items = await prisma.previewHighlight.findMany({
    where: {
      owner: { username, ...visibleAuthor(userId) },
      stories: { some: {} },
    },
    select: {
      ...highlightFields,
      stories: { ...highlightFields.stories, where: { story: visibleStory(userId) } },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 20,
  })
  return { items: items.map((el) => highlightCard(el)).filter((el) => el.stories.length > 0) }
}

export async function getHighlightStories(userId: string) {
  const items = await prisma.story.findMany({
    where: { authorId: userId },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    select: storyFields,
    take: 50,
  })
  return { items: items.map((el) => storyCard(el)) }
}

export async function createHighlight(userId: string, title: string, storyIds: string[]) {
  try {
    const highlight = await prisma.previewHighlight.create({
      data: {
        ownerId: userId,
        title,
        stories: {
          create: storyIds.map((el, position) => ({
            position,
            story: { connect: { id: el, authorId: userId } },
          })),
        },
      },
      select: highlightFields,
    })
    return highlightCard(highlight)
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') return null
    throw error
  }
}

export async function deleteHighlight(userId: string, highlightId: string) {
  const result = await prisma.previewHighlight.deleteMany({
    where: { id: highlightId, ownerId: userId },
  })
  return result.count === 1
}

export async function getHighlightMedia(userId: string, mediaId: string) {
  const story = await prisma.story.findFirst({
    where: {
      mediaId,
      ...visibleStory(userId),
      previewHighlights: { some: {} },
    },
    select: { authorId: true },
  })
  if (!story) return null
  return getMediaFile(story.authorId, mediaId)
}

export async function getRecommendations(userId: string) {
  const items = await prisma.user.findMany({
    where: {
      id: { not: userId },
      ...notBlocked(userId),
      isPrivate: false,
      NOT: {
        username: { startsWith: 'qa' },
        fullName: 'Demo',
        email: { endsWith: '@example.test' },
      },
      followers: { none: { followerId: userId } },
      OR: [{ posts: { some: { archivedAt: null } } }, { reels: { some: {} } }],
    },
    orderBy: [{ followers: { _count: 'desc' } }, { username: 'asc' }],
    take: 6,
    select: userFields,
  })
  return { items }
}
