import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeEach, expect, it, vi } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { getMediaFile } from '../src/modules/media/media.service.js'
import * as events from '../src/modules/notifications/notifications.events.js'
import {
  createReel,
  deleteReel,
  getReel,
  getReels,
  removeReelLike,
  setReelLike,
} from '../src/modules/stories-reels/reels.service.js'
import {
  createStory,
  deleteStory,
  getStoryAuthors,
  getUserStories,
  removeStoryLike,
  setStoryLike,
} from '../src/modules/stories-reels/stories.service.js'
import {
  getStoryArchive,
  getStoryViewers,
  viewStory,
} from '../src/modules/stories-reels/story-views.service.js'

const owner = randomUUID()
const viewer = randomUUID()
const other = randomUUID()
const users = [owner, viewer, other]
const username = owner.slice(0, 8)
const day = 24 * 60 * 60 * 1000

async function media(purpose: 'STORY' | 'REEL', duration?: number) {
  const file = await prisma.media.create({
    data: {
      ownerId: owner,
      purpose,
      fileName: randomUUID(),
      duration,
      size: 100,
      kind: duration === undefined ? 'IMAGE' : 'VIDEO',
      mimeType: duration === undefined ? 'image/png' : 'video/mp4',
    },
  })
  return file.id
}

async function publish() {
  const story = await createStory(owner, { mediaId: await media('STORY') })
  const reel = await createReel(owner, { mediaId: await media('REEL', 90000), caption: 'Кадр' })
  if (typeof story === 'string') throw new Error(story)
  if (typeof reel === 'string') throw new Error(reel)
  return { story, reel }
}

beforeEach(async () => {
  await prisma.user.createMany({
    data: users.map((el) => ({
      id: el,
      username: el.slice(0, 8),
      fullName: 'Тест',
      isPrivate: true,
      email: el + '@example.test',
      passwordHash: randomUUID(),
    })),
  })
  await prisma.follow.create({ data: { ownerId: owner, followerId: viewer, status: 'ACCEPTED' } })
})

afterEach(async () => {
  vi.restoreAllMocks()
  await prisma.story.deleteMany({ where: { authorId: owner } })
  await prisma.reel.deleteMany({ where: { authorId: owner } })
  await prisma.user.deleteMany({ where: { id: { in: users } } })
})

afterAll(async () => {
  await prisma.$disconnect()
})

it('[009-AC9][009-AC10] фото, границы 60 и 90 секунд, проверка назначения и владельца', async () => {
  const video = await media('STORY', 60000)
  expect(await createStory(viewer, { mediaId: video })).toBe('NOT_FOUND')
  expect(await createReel(owner, { mediaId: video, caption: '' })).toBe('NOT_FOUND')
  expect(await createStory(owner, { mediaId: video })).toMatchObject({ mediaKind: 'VIDEO' })
  expect(await createStory(owner, { mediaId: video })).toBe('NOT_FOUND')
  expect(await createStory(owner, { mediaId: await media('STORY', 60001) })).toBe('FILE_TOO_LONG')
  expect(await createReel(owner, { mediaId: await media('REEL', 90001), caption: '' })).toBe(
    'FILE_TOO_LONG',
  )
  expect(await createReel(owner, { mediaId: await media('REEL'), caption: '' })).toBe('FILE_TYPE')
  expect(await prisma.reel.count({ where: { authorId: owner } })).toBe(0)
  const { story, reel } = await publish()
  expect(story.mediaKind).toBe('IMAGE')
  expect(reel.caption).toBe('Кадр')
})

it('[009-AC1][009-AC2] закрытый профиль и прямые ссылки', async () => {
  const { story, reel } = await publish()
  for (const id of [owner, viewer]) {
    expect(await getUserStories(id, username)).toMatchObject([{ id: story.id }])
    expect(await getReel(id, reel.id)).toMatchObject({ id: reel.id })
    expect(await getMediaFile(id, story.mediaId)).toMatchObject({ mimeType: 'image/png' })
    expect(await getMediaFile(id, reel.mediaId)).toMatchObject({ mimeType: 'video/mp4' })
  }
  expect(await getStoryAuthors(other)).toEqual([])
  expect(await getUserStories(other, username)).toBe('NOT_FOUND')
  expect(await getReel(other, reel.id)).toBe('NOT_FOUND')
  expect((await getReels(other)).items.map((el) => el.id)).not.toContain(reel.id)
  expect(await getMediaFile(other, story.mediaId)).toBe('NOT_FOUND')
  expect(await getMediaFile(other, reel.mediaId)).toBe('NOT_FOUND')
  expect(await setStoryLike(other, story.id)).toBe('NOT_FOUND')
  expect(await setReelLike(other, reel.id)).toBe('NOT_FOUND')
  expect(await viewStory(other, story.id)).toBe('NOT_FOUND')
})

it('[009-AC6][009-AC7][009-AC8] 23:59:59, 24:00:00 и 24:00:01', async () => {
  const { story, reel } = await publish()
  const end = new Date(story.createdAt).getTime() + day
  const clock = vi.spyOn(Date, 'now').mockReturnValue(end - 1000)
  expect(await getUserStories(viewer, username)).toHaveLength(1)
  expect(await getMediaFile(viewer, story.mediaId)).not.toBe('NOT_FOUND')
  expect((await getStoryArchive(owner)).items).toEqual([])
  for (const time of [end, end + 1000]) {
    clock.mockReturnValue(time)
    expect(await getUserStories(viewer, username)).toEqual([])
    expect(await getStoryAuthors(viewer)).toEqual([])
    expect(await getMediaFile(viewer, story.mediaId)).toBe('NOT_FOUND')
    expect(await getMediaFile(owner, story.mediaId)).not.toBe('NOT_FOUND')
    expect((await getStoryArchive(owner)).items).toMatchObject([{ id: story.id }])
    expect((await getStoryArchive(viewer)).items).toEqual([])
    expect(await getReel(viewer, reel.id)).toMatchObject({ id: reel.id })
  }
})

it('[009-AC3][009-AC11] свои лайки, одно событие, повторная проверка срока', async () => {
  const { story, reel } = await publish()
  const sent = vi.spyOn(events, 'sendEvent')
  for (const id of [owner, viewer, viewer]) {
    expect(await setStoryLike(id, story.id)).toBeUndefined()
    expect(await setReelLike(id, reel.id)).toBeUndefined()
  }
  expect(sent).toHaveBeenCalledTimes(2)
  expect(await getUserStories(viewer, username)).toMatchObject([{ liked: true }])
  expect(await getReel(viewer, reel.id)).toMatchObject({ liked: true, likeCount: 2 })
  await removeStoryLike(viewer, story.id)
  await removeReelLike(viewer, reel.id)
  expect(await getUserStories(owner, username)).toMatchObject([{ liked: true }])
  expect(await getUserStories(viewer, username)).toMatchObject([{ liked: false }])
  expect(await getReel(viewer, reel.id)).toMatchObject({ liked: false, likeCount: 1 })
  vi.spyOn(Date, 'now').mockReturnValue(new Date(story.createdAt).getTime() + day)
  expect(await setStoryLike(viewer, story.id)).toBe('NOT_FOUND')
  expect(await removeStoryLike(owner, story.id)).toBe('NOT_FOUND')
  expect(await viewStory(viewer, story.id)).toBe('NOT_FOUND')
  expect(sent).toHaveBeenCalledTimes(2)
  expect(await prisma.storyLike.count({ where: { storyId: story.id } })).toBe(1)
})

it('[009-AC4][009-AC5] удаляет только автор, старые ссылки закрыты для всех', async () => {
  const { story, reel } = await publish()
  expect(await deleteStory(viewer, story.id)).toBe('NOT_FOUND')
  expect(await deleteReel(viewer, reel.id)).toBe('NOT_FOUND')
  expect(await deleteStory(owner, story.id)).toBeUndefined()
  expect(await deleteReel(owner, reel.id)).toBeUndefined()
  for (const id of [viewer, owner]) {
    expect(await getMediaFile(id, story.mediaId)).toBe('NOT_FOUND')
    expect(await getMediaFile(id, reel.mediaId)).toBe('NOT_FOUND')
    expect(await getReel(id, reel.id)).toBe('NOT_FOUND')
  }
  vi.spyOn(Date, 'now').mockReturnValue(Date.now() + day)
  expect((await getStoryArchive(owner)).items).toEqual([])
})

it('[009-AC12] цветное, серое и отсутствующее кольцо', async () => {
  expect(await getStoryAuthors(viewer)).toEqual([])
  const first = await publish()
  const second = await publish()
  await viewStory(viewer, first.story.id)
  expect(await getStoryAuthors(viewer)).toMatchObject([{ hasUnseen: true }])
  await viewStory(viewer, second.story.id)
  expect(await getStoryAuthors(viewer)).toMatchObject([{ hasUnseen: false }])
  await prisma.follow.deleteMany({ where: { ownerId: owner, followerId: viewer } })
  expect(await getStoryAuthors(viewer)).toEqual([])
  expect(await getUserStories(viewer, username)).toBe('NOT_FOUND')
  expect(await getMediaFile(viewer, first.story.mediaId)).toBe('NOT_FOUND')
})

it('[009-AC14] автор видит зрителя один раз, остальным список недоступен', async () => {
  const { story } = await publish()
  await viewStory(owner, story.id)
  await viewStory(viewer, story.id)
  await viewStory(viewer, story.id)
  expect(await getStoryViewers(owner, story.id)).toMatchObject({ items: [{ id: viewer }] })
  expect(await getStoryViewers(viewer, story.id)).toBe('NOT_FOUND')
  expect(await getStoryViewers(other, story.id)).toBe('NOT_FOUND')
})

it('[009-AC1][009-AC7][009-AC14] одинаковое время и вторая страница без повторов', async () => {
  const createdAt = new Date('2020-01-01T00:00:00Z')
  const date = new Date('2150-01-01T00:00:00Z')
  const viewers = Array.from({ length: 21 }, () => randomUUID())
  try {
    const { story } = await publish()
    await prisma.user.createMany({
      data: viewers.map((el) => ({
        id: el,
        username: el.slice(0, 8),
        fullName: 'Тест',
        email: el + '@example.test',
        passwordHash: randomUUID(),
      })),
    })
    await prisma.storyView.createMany({
      data: viewers.map((el) => ({ userId: el, storyId: story.id, createdAt })),
    })
    for (const id of viewers) {
      await prisma.story.create({
        data: { id, authorId: owner, mediaId: await media('STORY'), createdAt },
      })
      await prisma.reel.create({
        data: { id, authorId: owner, mediaId: await media('REEL', 2000), createdAt: date },
      })
    }
    const archive = await getStoryArchive(owner)
    const reels = await getReels(viewer)
    const views = await getStoryViewers(owner, story.id)
    if (typeof views === 'string') throw new Error(views)
    const moreViews = await getStoryViewers(owner, story.id, views.nextCursor ?? undefined)
    if (typeof moreViews === 'string') throw new Error(moreViews)
    const moreStories = await getStoryArchive(owner, archive.nextCursor ?? undefined)
    const moreReels = await getReels(viewer, reels.nextCursor ?? undefined)
    for (const page of [archive, reels, views]) expect(page.items).toHaveLength(20)
    for (const items of [
      [...views.items, ...moreViews.items],
      [...archive.items, ...moreStories.items],
      [...reels.items, ...moreReels.items],
    ]) {
      const ids = items.slice(0, 21).map((el) => el.id)
      expect(new Set(ids)).toEqual(new Set(viewers))
    }
  } finally {
    await prisma.user.deleteMany({ where: { id: { in: viewers } } })
  }
})
