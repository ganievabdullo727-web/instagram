import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, beforeEach, expect, it } from 'vitest'
import { getReel } from '../src/modules/stories-reels/reels.service.js'
import { prisma } from '../src/lib/prisma.js'
import { getExplore } from '../src/modules/explore/explore.service.js'
import {
  getSaved,
  savePost,
  saveReel,
  unsavePost,
  unsaveReel,
} from '../src/modules/explore/saved.service.js'

const owner = randomUUID()
const viewer = randomUUID()
const other = randomUUID()
const users = [owner, viewer, other]
const postId = randomUUID()
const reelId = randomUUID()
// Даты раньше набора 007, чтобы не менять порядок его ленты при параллельном запуске.
const date = new Date('2090-01-01T00:00:00Z')
let startCursor: string | undefined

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

async function createReels(count: number, createdAt: Date) {
  const files = Array.from({ length: count }, () => ({
    id: randomUUID(),
    ownerId: owner,
    fileName: randomUUID(),
    size: 100,
    kind: 'VIDEO' as const,
    purpose: 'REEL' as const,
    mimeType: 'video/mp4',
  }))
  await prisma.media.createMany({ data: files })
  const reels = files.map((el) => ({
    id: randomUUID(),
    mediaId: el.id,
    authorId: owner,
    createdAt,
  }))
  await prisma.reel.createMany({ data: reels })
  return reels
}

// После e2e в Explore могут остаться публикации других пользователей.
async function getStartCursor() {
  const existing = await getExplore(viewer)
  if (existing.items.length === 0) return undefined

  // Сервер не выдаёт курсор последней страницы. Сдвигаем её границу старыми роликами.
  const tail = await createReels(20, new Date(0))
  const ids = tail.map((el) => el.id)
  const total = (await prisma.post.count()) + (await prisma.reel.count())
  let page = await getExplore(viewer)
  let cursor: string | undefined
  for (let read = 0; page.nextCursor && read < total; read += 20) {
    cursor = page.nextCursor
    page = await getExplore(viewer, cursor)
  }
  expect(page.nextCursor).toBeNull()
  for (const item of page.items) expect(ids).toContain(item.id)
  await prisma.reel.deleteMany({ where: { authorId: owner, id: { in: ids } } })
  return cursor
}

beforeEach(async () => {
  await prisma.user.createMany({
    data: users.map((el) => ({
      id: el,
      username: el.slice(0, 12),
      fullName: 'Тест',
      email: el + '@example.test',
      passwordHash: randomUUID(),
    })),
  })
  startCursor = await getStartCursor()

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
  const first = await getExplore(viewer, startCursor)
  const ids = first.items.map((el) => el.id)
  expect(ids).toContain(postId)
  expect(ids).toContain(reelId)
  expect(ids).not.toContain(story.id)
  await prisma.post.update({ where: { id: postId }, data: { archivedAt: new Date() } })
  const archived = await getExplore(viewer, startCursor)
  expect(archived.items.find((el) => el.id === postId)).toBeUndefined()
  await prisma.post.update({ where: { id: postId }, data: { archivedAt: null } })
  await prisma.user.update({ where: { id: owner }, data: { isPrivate: true } })
  const next = await getExplore(viewer, startCursor)
  expect(next.items.find((el) => el.id === postId || el.id === reelId)).toBeUndefined()
})

it('[008-AC3][008-AC4] ответ учитывается, выключенное обсуждение не учитывается', async () => {
  await prisma.postLike.createMany({ data: [viewer, other].map((el) => ({ userId: el, postId })) })
  await prisma.reelLike.createMany({ data: users.map((el) => ({ userId: el, reelId })) })
  const root = await prisma.comment.create({ data: { authorId: viewer, postId, text: 'Вопрос' } })
  await prisma.comment.create({
    data: { authorId: owner, postId, parentId: root.id, text: 'Ответ' },
  })
  const first = await getExplore(viewer, startCursor)
  const before = first.items.filter((el) => el.id === postId || el.id === reelId)
  expect(before.map((el) => el.id)).toEqual([postId, reelId])
  await prisma.post.update({ where: { id: postId }, data: { commentsDisabled: true } })
  const next = await getExplore(viewer, startCursor)
  const after = next.items.filter((el) => el.id === postId || el.id === reelId)
  expect(after.map((el) => el.id)).toEqual([reelId, postId])
})

it('[008-AC5] при равном балле новый выше, нет баллов и счётчиков', async () => {
  await prisma.reel.update({ where: { id: reelId }, data: { createdAt: new Date('2089-01-01') } })
  const { items } = await getExplore(viewer, startCursor)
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

it('[008-AC3][008-AC5][R-053] просмотренный пост с четырьмя комментариями не сдвигает новые страницы', async () => {
  await prisma.comment.createMany({
    data: Array.from({ length: 4 }, () => ({ authorId: other, postId, text: 'Ответ' })),
  })
  const cursor = await getStartCursor()
  const reels = await createReels(21, date)
  const first = await getExplore(viewer, cursor)
  const second = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(first.items).toHaveLength(20)
  expect(second.items).toHaveLength(1)
  expect(second.nextCursor).toBeNull()
  const ids = [...first.items, ...second.items].map((el) => el.id)
  for (const reel of reels) expect(ids).toContain(reel.id)
  expect(await prisma.comment.count({ where: { postId } })).toBe(4)
})

it('[008-AC3][008-AC5][008-AC9] граница из 20 записей переживает удаление', async () => {
  const createdAt = new Date('2095-01-01')
  const reels = await createReels(23, createdAt)
  await prisma.savedReel.createMany({
    data: reels.map((el) => ({ userId: viewer, reelId: el.id, createdAt })),
  })
  const first = await getExplore(viewer, startCursor)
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
  expect(next.items.find((el) => ids.find((item) => item === el.id) !== undefined)).toBeUndefined()
})

it('[008-AC3][008-AC5][R-053] после снижения рейтинга и удаления записей 19–21 не теряет следующие ролики', async () => {
  let ids: string[] = []
  for (const index of Array.from({ length: 23 }, (_, index) => index)) {
    const users = index < 20 ? [owner, viewer, other] : [owner, viewer]
    const reel = await prisma.reel.create({
      data: {
        authorId: owner,
        mediaId: await media('REEL'),
        createdAt: new Date(date.getTime() + index),
        likes: { create: users.map((el) => ({ userId: el })) },
      },
      select: { id: true },
    })
    ids = [...ids, reel.id]
  }
  const first = await getExplore(viewer, startCursor)
  expect(first.items).toHaveLength(20)
  expect(first.items[19].id).toBe(ids[0])
  expect(first.nextCursor?.length).toBeLessThanOrEqual(200)
  // Баллы обеих записей меняются до следующего запроса.
  await prisma.reelLike.deleteMany({ where: { reelId: { in: [ids[0], ids[22]] } } })
  const changed = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(changed.items.slice(0, 2).map((el) => el.id)).toEqual([ids[21], ids[20]])
  // Падают отметки и у 19-й записи. Рейтинг двух следующих роликов не изменился.
  await prisma.reelLike.deleteMany({ where: { reelId: ids[1] } })
  const afterDrop = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(afterDrop.items.slice(0, 2).map((el) => el.id)).toEqual([ids[21], ids[20]])
  expect(
    afterDrop.items.find((el) => first.items.find((item) => item.id === el.id)),
  ).toBeUndefined()

  await prisma.reel.deleteMany({ where: { id: { in: [ids[0], ids[22]] } } })
  const next = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(next.items.slice(0, 2).map((el) => el.id)).toEqual([ids[21], ids[20]])

  // После удаления соседних роликов доступны и две записи без лайков.
  await prisma.reel.delete({ where: { id: ids[1] } })
  const refreshed = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(refreshed.items.slice(0, 2).map((el) => el.id)).toEqual([ids[21], ids[20]])
  expect(refreshed.items.map((el) => el.id)).toContain(postId)
  expect(refreshed.items.map((el) => el.id)).toContain(reelId)
  expect(
    refreshed.items.find((el) => first.items.find((item) => item.id === el.id)),
  ).toBeUndefined()
})

it('[008-AC3][008-AC5][R-053] после массового снятия лайков видны все посты со скрытым счётчиком', async () => {
  let ids: string[] = []
  for (const index of Array.from({ length: 23 }, (_, index) => index)) {
    const likes = index < 20 ? users : [viewer, other]
    const post = await prisma.post.create({
      data: {
        authorId: owner,
        hideLikes: true,
        media: { create: { mediaId: await media('POST'), position: 0 } },
        createdAt: new Date(date.getTime() + index),
        likes: { create: likes.map((el) => ({ userId: el })) },
      },
      select: { id: true },
    })
    ids = [...ids, post.id]
  }

  const first = await getExplore(viewer, startCursor)
  expect(first.items).toHaveLength(20)
  expect(first.nextCursor?.length).toBeLessThanOrEqual(200)
  await prisma.postLike.deleteMany({ where: { postId: { in: [ids[2], ids[1], ids[0], ids[22]] } } })
  const next = await getExplore(viewer, first.nextCursor ?? undefined)
  const own = next.items.filter((el) => ids.find((id) => id === el.id) !== undefined)
  expect(own.map((el) => el.id)).toEqual([ids[21], ids[20], ids[22]])
  expect(next.items.find((el) => first.items.find((item) => item.id === el.id))).toBeUndefined()

  await prisma.postLike.deleteMany({ where: { postId: { in: ids.slice(0, 20) } } })
  const allChanged = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(allChanged.items.slice(0, 2).map((el) => el.id)).toEqual([ids[21], ids[20]])
  for (const item of next.items) {
    expect(item).not.toHaveProperty('score')
    expect(item).not.toHaveProperty('likeCount')
  }
})

it('[008-AC3][008-AC5][R-053] на третьей странице видны новый лидер и ролики после потери лайков', async () => {
  let ids: string[] = []
  for (const index of Array.from({ length: 43 }, (_, index) => index)) {
    const reel = await prisma.reel.create({
      data: {
        authorId: owner,
        mediaId: await media('REEL'),
        createdAt: new Date(date.getTime() - index),
        likes: { create: [{ userId: viewer }] },
      },
      select: { id: true },
    })
    ids = [...ids, reel.id]
  }
  const first = await getExplore(viewer, startCursor)
  const second = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(first.items.map((el) => el.id)).toEqual(ids.slice(0, 20))
  expect(second.items.map((el) => el.id)).toEqual(ids.slice(20, 40))
  expect(second.nextCursor?.length).toBeLessThanOrEqual(200)

  // Между запросами выше всех роликов поднялся пост со скрытым счётчиком.
  await prisma.postLike.createMany({ data: users.map((userId) => ({ userId, postId })) })
  const afterLike = await getExplore(viewer, second.nextCursor ?? undefined)
  expect(afterLike.items.slice(0, 4).map((el) => el.id)).toEqual([postId, ...ids.slice(40)])

  await prisma.reelLike.deleteMany({ where: { reelId: { in: ids.slice(38, 41) } } })
  const third = await getExplore(viewer, second.nextCursor ?? undefined)
  expect(third.items.slice(0, 3).map((el) => el.id)).toEqual([postId, ...ids.slice(41)])
  expect(third.items.map((el) => el.id)).toContain(ids[40])
  expect(third.items.find((el) => ids.slice(0, 40).find((id) => id === el.id))).toBeUndefined()
  expect(third.nextCursor).toBeNull()
})

it('[008-AC3][008-AC5][R-053] при обмене местами видны все публикации ровно один раз', async () => {
  const createdAt = new Date('2095-01-01')
  let ids: string[] = []
  for (const index of Array.from({ length: 43 }, (_, index) => index)) {
    const post = await prisma.post.create({
      data: {
        authorId: owner,
        createdAt: new Date(createdAt.getTime() - index),
        hideLikes: true,
        media: { create: { mediaId: await media('POST'), position: 0 } },
        likes: { create: [{ userId: viewer }] },
      },
      select: { id: true },
    })
    ids = [...ids, post.id]
  }

  const first = await getExplore(viewer, startCursor)
  expect(first.items.map((el) => el.id)).toEqual(ids.slice(0, 20))

  expect(first.nextCursor).toBeTruthy()
  const home = await getExplore(viewer)
  const foreign = await getExplore(other, first.nextCursor ?? undefined)
  expect(foreign.items).toEqual(home.items)
  const unknown = await getExplore(viewer, randomUUID())
  expect(unknown.items).toEqual(home.items)

  // 21-я запись стала первой, а первая опустилась. Место 18 не изменилось.
  await prisma.postLike.create({ data: { postId: ids[20], userId: other } })
  await prisma.postLike.deleteMany({ where: { postId: ids[0] } })
  const second = await getExplore(viewer, first.nextCursor ?? undefined)
  expect(second.items.map((el) => el.id)).toEqual(ids.slice(20, 40))

  // Теперь вверх поднялся ещё не показанный Reel, а часть постов потеряла лайки.
  await prisma.reelLike.createMany({ data: users.map((userId) => ({ userId, reelId })) })
  await prisma.postLike.deleteMany({ where: { postId: { in: ids.slice(20, 35) } } })
  const third = await getExplore(viewer, second.nextCursor ?? undefined)
  const own = third.items.filter(
    (el) => el.id === reelId || el.id === postId || ids.find((id) => id === el.id) !== undefined,
  )
  expect(own.map((el) => el.id)).toEqual([reelId, ...ids.slice(40), postId])
  expect(third.nextCursor).toBeNull()

  // Доступ проверяется и для старого курсора.
  await prisma.user.update({ where: { id: owner }, data: { isPrivate: true } })
  const closed = await getExplore(viewer, second.nextCursor ?? undefined)
  expect(closed.items.find((el) => ids.find((id) => id === el.id))).toBeUndefined()
  expect(closed.items.find((el) => el.id === reelId || el.id === postId)).toBeUndefined()
})

it('[008-AC3][008-AC5] изменение лайков на границе не прячет следующие записи', async () => {
  let ids: string[] = []
  for (const index of Array.from({ length: 23 }, (_, index) => index)) {
    const likes = index < 20 ? users : [viewer, other]
    const reel = await prisma.reel.create({
      data: {
        authorId: owner,
        mediaId: await media('REEL'),
        createdAt: new Date(date.getTime() - index),
        likes: { create: likes.map((el) => ({ userId: el })) },
      },
    })
    ids = [...ids, reel.id]
  }
  const first = await getExplore(viewer, startCursor)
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
