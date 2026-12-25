import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeEach, expect, it } from 'vitest'
import { getReel } from '../src/modules/stories-reels/stories-reels.service.js'
import { prisma } from '../src/lib/prisma.js'
import {
  getExplore,
  getSaved,
  savePost,
  saveReel,
  unsavePost,
  unsaveReel,
} from '../src/modules/explore/explore.service.js'

const owner = randomUUID()
const viewer = randomUUID()
const other = randomUUID()
const users = [owner, viewer, other]
const postId = randomUUID()
const reelId = randomUUID()
// Даты раньше набора 007, чтобы не менять порядок его ленты при параллельном запуске.
const date = new Date('2090-01-01T00:00:00Z')

async function media(purpose: 'POST' | 'REEL' | 'STORY') {
  const file = await prisma.media.create({
    data: {
      ownerId: owner,
      purpose,
      fileName: randomUUID(),
      kind: purpose === 'REEL' ? 'VIDEO' : 'IMAGE',
      mimeType: purpose === 'REEL' ? 'video/mp4' : 'image/png',
      size: 100,
    },
  })
  return file.id
}

beforeEach(async () => {
  await prisma.user.createMany({
    data: users.map((id) => ({
      id,
      username: id.slice(0, 12),
      fullName: 'Тест',
      email: id + '@example.test',
      passwordHash: randomUUID(),
    })),
  })
  await prisma.post.create({
    data: {
      id: postId,
      authorId: owner,
      createdAt: date,
      hideLikes: true,
      media: { create: { mediaId: await media('POST'), position: 0 } },
    },
  })
  await prisma.reel.create({
    data: { id: reelId, authorId: owner, mediaId: await media('REEL'), createdAt: date },
  })
})

afterEach(async () => {
  await prisma.post.deleteMany({ where: { authorId: owner } })
  await prisma.reel.deleteMany({ where: { authorId: owner } })
  await prisma.story.deleteMany({ where: { authorId: owner } })
  await prisma.user.deleteMany({ where: { id: { in: users } } })
})

afterAll(async () => {
  await prisma.$disconnect()
})

it('[008-AC1][008-AC2] только активные публичные материалы, даже для подписчика', async () => {
  const story = await prisma.story.create({
    data: { authorId: owner, mediaId: await media('STORY'), createdAt: date },
  })
  await prisma.follow.create({ data: { ownerId: owner, followerId: viewer, status: 'ACCEPTED' } })
  const first = await getExplore(viewer)
  const ids = first.items.map((el) => el.id)
  expect(ids).toContain(postId)
  expect(ids).toContain(reelId)
  expect(ids).not.toContain(story.id)
  await prisma.post.update({ where: { id: postId }, data: { archivedAt: new Date() } })
  const archived = await getExplore(viewer)
  expect(archived.items.find((el) => el.id === postId)).toBeUndefined()
  await prisma.post.update({ where: { id: postId }, data: { archivedAt: null } })
  await prisma.user.update({ where: { id: owner }, data: { isPrivate: true } })
  const next = await getExplore(viewer)
  expect(next.items.find((el) => el.id === postId || el.id === reelId)).toBeUndefined()
})

it('[008-AC3][008-AC4] ответ учитывается, выключенное обсуждение не учитывается', async () => {
  await prisma.postLike.createMany({ data: [viewer, other].map((userId) => ({ userId, postId })) })
  await prisma.reelLike.createMany({ data: users.map((userId) => ({ userId, reelId })) })
  const root = await prisma.comment.create({ data: { authorId: viewer, postId, text: 'Вопрос' } })
  await prisma.comment.create({
    data: { authorId: owner, postId, parentId: root.id, text: 'Ответ' },
  })
  const first = await getExplore(viewer)
  const before = first.items.filter((el) => el.id === postId || el.id === reelId)
  expect(before.map((el) => el.id)).toEqual([postId, reelId])
  await prisma.post.update({ where: { id: postId }, data: { commentsDisabled: true } })
  const next = await getExplore(viewer)
  const after = next.items.filter((el) => el.id === postId || el.id === reelId)
  expect(after.map((el) => el.id)).toEqual([reelId, postId])
})

it('[008-AC5] при равном балле новый выше, нет баллов и счётчиков', async () => {
  await prisma.reel.update({ where: { id: reelId }, data: { createdAt: new Date('2089-01-01') } })
  const { items } = await getExplore(viewer)
  const mine = items.filter((el) => el.id === postId || el.id === reelId)
  expect(mine.map((el) => el.id)).toEqual([postId, reelId])
  for (const el of mine) {
    expect(el).not.toHaveProperty('score')
    expect(el).not.toHaveProperty('likeCount')
  }
})

it('[008-AC6][008-AC7] повторы безопасны, удаляется только своя связь', async () => {
  await savePost(viewer, postId)
  await savePost(viewer, postId)
  await saveReel(viewer, reelId)
  await saveReel(viewer, reelId)
  await savePost(other, postId)
  expect((await getSaved(viewer)).items).toHaveLength(2)
  await unsavePost(viewer, postId)
  expect((await getSaved(viewer)).items.map((el) => el.id)).toEqual([reelId])
  await unsaveReel(viewer, reelId)
  expect((await getSaved(viewer)).items).toHaveLength(0)
  expect((await getSaved(other)).items[0].id).toBe(postId)
  expect(await prisma.reel.count({ where: { id: reelId } })).toBe(1)
})

it('[008-AC8][008-AC9][008-AC10] доступ проверяется при записи и чтении', async () => {
  await prisma.user.update({ where: { id: owner }, data: { isPrivate: true } })
  await prisma.follow.create({ data: { ownerId: owner, followerId: viewer, status: 'ACCEPTED' } })
  await savePost(viewer, postId)
  await saveReel(viewer, reelId)
  expect((await getSaved(viewer)).items).toHaveLength(2)
  expect((await getSaved(other)).items).toHaveLength(0)
  await prisma.post.update({ where: { id: postId }, data: { archivedAt: new Date() } })
  expect((await getSaved(viewer)).items.map((el) => el.id)).toEqual([reelId])
  expect(await savePost(owner, postId)).toBe('NOT_FOUND')
  await prisma.follow.deleteMany({ where: { ownerId: owner, followerId: viewer } })
  expect((await getSaved(viewer)).items).toHaveLength(0)
  expect(await saveReel(other, reelId)).toBe('NOT_FOUND')
  expect(await getReel(viewer, reelId)).toBe('NOT_FOUND')
  await prisma.reel.delete({ where: { id: reelId } })
  expect(await saveReel(owner, reelId)).toBe('NOT_FOUND')
  expect(await prisma.savedReel.count({ where: { reelId } })).toBe(0)
})

it('[008-AC3][008-AC5][008-AC9] граница из 20 записей переживает удаление', async () => {
  const files = Array.from({ length: 23 }, () => ({
    id: randomUUID(),
    ownerId: owner,
    fileName: randomUUID(),
    size: 100,
    kind: 'VIDEO' as const,
    purpose: 'REEL' as const,
    mimeType: 'video/mp4',
  }))
  await prisma.media.createMany({ data: files })
  const createdAt = new Date('2095-01-01')
  const reels = files.map((el) => ({
    id: randomUUID(),
    mediaId: el.id,
    authorId: owner,
    createdAt,
  }))
  await prisma.reel.createMany({ data: reels })
  await prisma.savedReel.createMany({
    data: reels.map((el) => ({ userId: viewer, reelId: el.id, createdAt })),
  })
  const first = await getExplore(viewer)
  const saved = await getSaved(viewer)
  expect(first.items).toHaveLength(20)
  expect(saved.items).toHaveLength(20)
  await prisma.reel.delete({ where: { id: saved.items[19].id } })
  const all = await getSaved(viewer)
  await unsaveReel(viewer, all.items[19].id)
  const more = await getSaved(viewer, saved.nextCursor ?? undefined)
  expect(more.items).toHaveLength(2)
  const next = await getExplore(viewer, first.nextCursor ?? undefined)
  const ids = first.items.map((el) => el.id)
  expect(next.items.find((el) => ids.find((id) => id === el.id) !== undefined)).toBeUndefined()
})

it('[008-AC3][008-AC5] изменение лайков на границе не прячет следующие записи', async () => {
  const ids: string[] = []
  for (const index of Array.from({ length: 23 }, (_, index) => index)) {
    const likes = index < 20 ? users : [viewer, other]
    const reel = await prisma.reel.create({
      data: {
        authorId: owner,
        mediaId: await media('REEL'),
        createdAt: new Date(date.getTime() - index),
        likes: { create: likes.map((userId) => ({ userId })) },
      },
    })
    ids.push(reel.id)
  }
  const first = await getExplore(viewer)
  expect(first.items.map((el) => el.id)).toEqual(ids.slice(0, 20))
  await prisma.reelLike.deleteMany({ where: { reelId: ids[20], userId: viewer } })
  const moved = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(moved.items.slice(0, 3).map((el) => el.id)).toEqual([ids[21], ids[22], ids[20]])

  await prisma.reelLike.create({ data: { reelId: ids[20], userId: viewer } })
  await prisma.reelLike.deleteMany({ where: { reelId: ids[19] } })
  const next = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(next.items.slice(0, 3).map((el) => el.id)).toEqual(ids.slice(20))
  expect(next.items.find((el) => el.id === ids[19])).toBeUndefined()
})
