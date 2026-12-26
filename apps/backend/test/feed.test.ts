import { randomUUID } from 'node:crypto'
import { afterAll, afterEach, expect, it, vi } from 'vitest'
import { makeCursor } from '../src/lib/cursor.js'
import { prisma } from '../src/lib/prisma.js'
import { createNotification, sendEvent } from '../src/modules/notifications/notifications.events.js'
import { removeCommentLike, setCommentLike } from '../src/modules/comments/comment-likes.service.js'
import {
  createComment,
  deleteComment,
  getComments,
  getReplies,
} from '../src/modules/comments/comments.service.js'
import {
  getFeed,
  getPostLikes,
  removePostLike,
  setPostLike,
} from '../src/modules/feed/feed.service.js'
import { archivePost, restorePost } from '../src/modules/posts/archive.service.js'

vi.mock('../src/modules/notifications/notifications.events.js')

// Только свои тестовые пользователи. Дата отделяет набор от обычных постов в базе.
let userIds: string[] = []
const prefix = randomUUID().slice(0, 12)
const date = new Date('2110-01-01T00:00:00Z')
async function person(name: string, isPrivate = false) {
  const username = prefix + name
  const user = await prisma.user.create({
    data: {
      username,
      fullName: name,
      email: username + '@example.test',
      passwordHash: randomUUID(),
      isPrivate,
    },
    select: { id: true },
  })
  userIds = [...userIds, user.id]
  return user.id
}

async function post(authorId: string, createdAt = date) {
  const item = await prisma.post.create({ data: { authorId, createdAt }, select: { id: true } })
  return item.id
}

afterEach(async () => {
  vi.clearAllMocks()
  await prisma.user.deleteMany({ where: { id: { in: userIds } } })
  userIds = []
})

afterAll(async () => {
  await prisma.$disconnect()
})

it('[007-AC1][007-AC2] видны только свои, открытые и одобренные посты, без архива и повторов', async () => {
  const viewer = await person('viewer', true)
  const open = await person('open')
  const closed = await person('closed', true)
  const pending = await person('pending', true)
  await prisma.follow.createMany({
    data: [
      { followerId: viewer, ownerId: closed, status: 'ACCEPTED' },
      { followerId: viewer, ownerId: pending, status: 'PENDING' },
    ],
  })
  const mine = await post(viewer)
  const visible = await post(open)
  const approved = await post(closed)
  await post(pending)
  await post(await person('other', true))
  await archivePost(viewer, await post(viewer))
  await archivePost(open, await post(open))
  const deleted = await post(open)
  await prisma.post.delete({ where: { id: deleted } })
  const page = await getFeed(viewer)
  const ids = page.items.filter((el) => el.createdAt === date.toISOString()).map((el) => el.id)
  expect(ids).toHaveLength(3)
  expect(ids).toEqual(expect.arrayContaining([mine, visible, approved]))
})

it('[007-AC3][006-AC10] стабильный порядок по времени и ID, восстановление на прежнее место', async () => {
  const owner = await person('owner', true)
  const older = await post(owner)
  const sameTime = await post(owner)
  const latest = await post(owner, new Date('2111-01-01T00:00:00Z'))
  const expected = older > sameTime ? [latest, older, sameTime] : [latest, sameTime, older]
  for (const attempt of [1, 2]) {
    const page = await getFeed(owner)
    expect(page.items.slice(0, 3).map((el) => el.id)).toEqual(expected)
    if (attempt === 1) {
      await archivePost(owner, expected[1])
      const hidden = await getFeed(owner)
      expect(hidden.items.find((el) => el.id === expected[1])).toBeUndefined()
      await restorePost(owner, expected[1])
    }
  }
})

it('[007-AC13] 45 постов с равным временем, удаление записи курсора не теряет следующую порцию', async () => {
  const owner = await person('owner', true)
  // Дата раньше обычных публикаций, чтобы не зависеть от остальных тестов.
  const createdAt = new Date('2000-01-01T00:00:00Z')
  const posts = Array.from({ length: 45 }, () => ({ authorId: owner, createdAt }))
  await prisma.post.createMany({ data: posts })
  const ordered = await prisma.post.findMany({
    where: { authorId: owner },
    orderBy: { id: 'desc' },
    select: { id: true },
  })
  const first = await getFeed(
    owner,
    makeCursor({ createdAt: new Date('2001-01-01T00:00:00Z'), id: owner }),
  )
  expect(first.items.map((el) => el.id)).toEqual(ordered.slice(0, 20).map((el) => el.id))
  expect(first.nextCursor).toBeTruthy()
  const before = await getFeed(owner, first.nextCursor ?? undefined)
  await prisma.post.delete({ where: { id: ordered[19].id, authorId: owner } })
  const second = await getFeed(owner, first.nextCursor ?? undefined)
  const third = await getFeed(owner, second.nextCursor ?? undefined)
  expect(second).toEqual(before)
  expect(second.items).toHaveLength(20)
  expect(third.items).toHaveLength(5)
  expect([...first.items, ...second.items, ...third.items].map((el) => el.id)).toEqual(
    ordered.map((el) => el.id),
  )
  expect(third.nextCursor).toBeNull()
})

it('[007-AC4][007-AC5] два одновременных лайка дают одну запись и одно событие, удаляется только свой лайк', async () => {
  const owner = await person('owner')
  const viewer = await person('viewer')
  const postId = await post(owner)
  const comment = await prisma.comment.create({ data: { postId, authorId: owner, text: 'Фото' } })
  const commentId = comment.id
  await setPostLike(owner, postId)
  await setCommentLike(owner, commentId)
  expect(createNotification).not.toHaveBeenCalled()
  const first = setPostLike(viewer, postId)
  const again = setPostLike(viewer, postId)
  expect(await first).toBeUndefined()
  expect(await again).toBeUndefined()
  const like = setCommentLike(viewer, commentId)
  const repeat = setCommentLike(viewer, commentId)
  expect(await like).toBeUndefined()
  expect(await repeat).toBeUndefined()
  expect(await prisma.postLike.count({ where: { postId } })).toBe(2)
  expect(await prisma.commentLike.count({ where: { commentId } })).toBe(2)
  expect(createNotification).toHaveBeenCalledTimes(2)
  expect(sendEvent).toHaveBeenCalledTimes(2)
  for (const kind of ['POST_LIKE', 'COMMENT_LIKE']) {
    const notice = { kind, actorId: viewer, recipientId: owner }
    expect(createNotification).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining(notice),
    )
    expect(sendEvent).toHaveBeenCalledWith(expect.objectContaining(notice))
  }
  await removePostLike(viewer, postId)
  await removeCommentLike(viewer, commentId)
  expect(await prisma.postLike.findMany({ where: { postId }, select: { userId: true } })).toEqual([
    { userId: owner },
  ])
  expect(
    await prisma.commentLike.findMany({ where: { commentId }, select: { userId: true } }),
  ).toEqual([{ userId: owner }])
  await prisma.post.update({ where: { id: postId }, data: { hideLikes: true } })
  expect((await getFeed(viewer)).items.find((el) => el.id === postId)?.likeCount).toBeNull()
  expect((await getFeed(owner)).items.find((el) => el.id === postId)?.likeCount).toBe(1)
})

it('[007-AC11] после отписки нельзя ни добавить, ни снять лайк, при ошибке уведомления запись отменяется', async () => {
  const owner = await person('owner', true)
  const viewer = await person('viewer')
  const postId = await post(owner)
  const comment = await prisma.comment.create({ data: { postId, authorId: owner, text: 'Фото' } })
  const follow = await prisma.follow.create({
    data: { ownerId: owner, followerId: viewer, status: 'ACCEPTED' },
  })
  vi.mocked(createNotification).mockRejectedValueOnce(new Error('Отказ'))
  await expect(setPostLike(viewer, postId)).rejects.toThrow('Отказ')
  expect(await prisma.postLike.count({ where: { postId } })).toBe(0)
  expect(sendEvent).not.toHaveBeenCalled()
  await setPostLike(viewer, postId)
  await setCommentLike(viewer, comment.id)
  await prisma.follow.delete({ where: { id: follow.id } })
  vi.clearAllMocks()
  expect(await removePostLike(viewer, postId)).toBe('NOT_FOUND')
  expect(await setPostLike(viewer, postId)).toBe('NOT_FOUND')
  expect(await removeCommentLike(viewer, comment.id)).toBe('NOT_FOUND')
  expect(await setCommentLike(viewer, comment.id)).toBe('NOT_FOUND')
  expect(await prisma.postLike.count({ where: { postId } })).toBe(1)
  expect(await prisma.commentLike.count({ where: { commentId: comment.id } })).toBe(1)
  expect(sendEvent).not.toHaveBeenCalled()
  expect(createNotification).not.toHaveBeenCalled()
})

it('[007-AC15] приватность и счётчик проверяются и для следующей страницы лайков', async () => {
  const owner = await person('owner')
  const viewer = await person('viewer')
  const postId = await post(owner)
  let likes: { userId: string; postId: string; createdAt: Date }[] = []
  for (const index of Array.from({ length: 21 }, (_, index) => index)) {
    const userId = await person('like' + index)
    likes = [...likes, { userId, postId, createdAt: date }]
  }
  await prisma.postLike.createMany({ data: likes })
  const first = await getPostLikes(viewer, postId)
  if (typeof first === 'string' || !first.nextCursor) throw new Error('Нет следующей страницы')
  expect(first.items).toHaveLength(20)
  const last = await getPostLikes(viewer, postId, first.nextCursor)
  if (typeof last === 'string') throw new Error('Нет второй страницы')
  expect(last.nextCursor).toBeNull()
  expect(last.items).toHaveLength(1)
  expect(new Set([...first.items, ...last.items].map((el) => el.id)).size).toBe(21)
  await prisma.post.update({ where: { id: postId }, data: { hideLikes: true } })
  expect(await getPostLikes(viewer, postId)).toBe('FORBIDDEN')
  expect(await getPostLikes(viewer, postId, first.nextCursor)).toBe('FORBIDDEN')
  expect(await getPostLikes(owner, postId)).toEqual(first)
  await prisma.user.update({ where: { id: owner }, data: { isPrivate: true } })
  expect(await getPostLikes(viewer, postId, first.nextCursor)).toBe('NOT_FOUND')
})

it('[007-AC6] ответы только внутри своего поста, получатели и откат при ошибке записи', async () => {
  const owner = await person('owner')
  const viewer = await person('viewer')
  const postId = await post(owner)
  const root = await createComment(viewer, { postId }, { text: 'Вопрос' })
  if (typeof root === 'string') throw new Error(root)
  expect(createNotification).toHaveBeenCalledWith(expect.anything(), {
    kind: 'COMMENT',
    actorId: viewer,
    recipientId: owner,
    postId,
    commentId: root.id,
  })
  const reply = await createComment(owner, { postId }, { parentId: root.id, text: 'Ответ' })
  if (typeof reply === 'string') throw new Error(reply)
  expect(createNotification).toHaveBeenCalledWith(expect.anything(), {
    kind: 'REPLY',
    actorId: owner,
    recipientId: viewer,
    postId,
    commentId: reply.id,
  })
  expect(await getComments(owner, { postId })).toMatchObject({
    items: [{ ...root, replyCount: 1 }],
  })
  expect(await getReplies(viewer, root.id)).toMatchObject({
    items: [{ ...reply, parentId: root.id }],
  })
  expect(sendEvent).toHaveBeenCalledTimes(2)
  vi.clearAllMocks()
  const otherPost = await post(owner)
  expect(
    await createComment(viewer, { postId: otherPost }, { parentId: root.id, text: 'Другой пост' }),
  ).toBe('NOT_FOUND')
  expect(createNotification).not.toHaveBeenCalled()
  vi.mocked(createNotification).mockRejectedValueOnce(new Error('Отказ'))
  await expect(createComment(viewer, { postId }, { text: 'Не записано' })).rejects.toThrow('Отказ')
  expect(await prisma.comment.count({ where: { postId } })).toBe(2)
  expect(sendEvent).not.toHaveBeenCalled()
})

it('[007-AC9][007-AC10][006-AC6] выключение скрывает ветку и блокирует запись из старой вкладки, включение возвращает ответы', async () => {
  const owner = await person('owner')
  const viewer = await person('viewer')
  const postId = await post(owner)
  const root = await createComment(viewer, { postId }, { text: 'Комментарий' })
  if (typeof root === 'string') throw new Error(root)
  await createComment(owner, { postId }, { text: 'Ответ', parentId: root.id })
  await prisma.post.update({ where: { id: postId }, data: { commentsDisabled: true } })
  vi.clearAllMocks()
  expect(await getComments(viewer, { postId })).toBe('COMMENTS_DISABLED')
  expect(await getReplies(viewer, root.id)).toBe('COMMENTS_DISABLED')
  expect(await createComment(viewer, { postId }, { text: 'Ещё' })).toBe('COMMENTS_DISABLED')
  expect(await createComment(owner, { postId }, { text: 'Ещё', parentId: root.id })).toBe(
    'COMMENTS_DISABLED',
  )
  expect(await setCommentLike(owner, root.id)).toBe('COMMENTS_DISABLED')
  expect(await removeCommentLike(owner, root.id)).toBe('COMMENTS_DISABLED')
  expect((await getFeed(viewer)).items.find((el) => el.id === postId)?.commentCount).toBe(0)
  expect(sendEvent).not.toHaveBeenCalled()
  await prisma.post.update({ where: { id: postId }, data: { commentsDisabled: false } })
  expect(await getComments(viewer, { postId })).toMatchObject({
    items: [{ id: root.id, replyCount: 1 }],
  })
  expect(await getReplies(viewer, root.id)).toMatchObject({ items: [{ text: 'Ответ' }] })
  expect(await createComment(viewer, { postId }, { text: 'Ещё', parentId: root.id })).toMatchObject(
    {
      text: 'Ещё',
    },
  )
})

it('[007-AC12] после потери доступа скрыты и запрещены комментарии и ответы', async () => {
  const owner = await person('owner', true)
  const viewer = await person('viewer')
  const postId = await post(owner)
  const follow = await prisma.follow.create({
    data: { ownerId: owner, followerId: viewer, status: 'ACCEPTED' },
  })
  const root = await createComment(owner, { postId }, { text: 'Комментарий' })
  if (typeof root === 'string') throw new Error(root)
  expect(await getComments(viewer, { postId })).toMatchObject({ items: [{ id: root.id }] })
  await prisma.follow.delete({ where: { id: follow.id } })
  expect(await getComments(viewer, { postId })).toBe('NOT_FOUND')
  expect(await getReplies(viewer, root.id)).toBe('NOT_FOUND')
  expect(await createComment(viewer, { postId }, { text: 'Поздно' })).toBe('NOT_FOUND')
  expect(await createComment(viewer, { postId }, { text: 'Поздно', parentId: root.id })).toBe(
    'NOT_FOUND',
  )
  expect(await prisma.comment.count({ where: { postId } })).toBe(1)
  expect(sendEvent).not.toHaveBeenCalled()
  expect(createNotification).not.toHaveBeenCalled()
})

it('[007-AC13] 45 комментариев с равным временем приходят по 20, 20, 5, в том числе после удаления курсора', async () => {
  const owner = await person('owner')
  const postId = await post(owner)
  const comments = Array.from({ length: 45 }, (_, index) => ({
    authorId: owner,
    postId,
    text: 'Текст ' + index,
    createdAt: date,
  }))
  await prisma.comment.createMany({ data: comments })
  const ordered = await prisma.comment.findMany({
    where: { postId },
    orderBy: { id: 'desc' },
    select: { id: true },
  })
  const first = await getComments(owner, { postId })
  if (typeof first === 'string' || !first.nextCursor) throw new Error('Нет первой страницы')
  const before = await getComments(owner, { postId }, first.nextCursor)
  expect(first.items.map((el) => el.id)).toEqual(ordered.slice(0, 20).map((el) => el.id))
  await prisma.comment.delete({ where: { id: ordered[19].id, authorId: owner, postId } })
  const second = await getComments(owner, { postId }, first.nextCursor)
  expect(second).toEqual(before)
  if (typeof second === 'string' || !second.nextCursor) throw new Error('Нет второй страницы')
  const last = await getComments(owner, { postId }, second.nextCursor)
  if (typeof last === 'string') throw new Error(last)
  expect([first.items.length, second.items.length, last.items.length]).toEqual([20, 20, 5])
  expect([...first.items, ...second.items, ...last.items].map((el) => el.id)).toEqual(
    ordered.map((el) => el.id),
  )
  expect(last.nextCursor).toBeNull()
})

it('[007-AC7][007-AC8] только автор удаляет свой текст, чужой ответ нельзя удалить даже владельцу поста', async () => {
  const owner = await person('owner')
  const viewer = await person('viewer')
  const other = await person('other')
  const postId = await post(owner)
  const root = await createComment(viewer, { postId }, { text: 'Корень' })
  if (typeof root === 'string') throw new Error(root)
  const reply = await createComment(other, { postId }, { text: 'Ответ', parentId: root.id })
  if (typeof reply === 'string') throw new Error(reply)
  expect(await deleteComment(owner, root.id)).toBe('NOT_FOUND')
  expect(await deleteComment(owner, reply.id)).toBe('NOT_FOUND')
  expect(await deleteComment(viewer, reply.id)).toBe('NOT_FOUND')
  expect(await deleteComment(other, reply.id)).toBeUndefined()
  expect(await getReplies(viewer, root.id)).toEqual({ items: [], nextCursor: null })
  expect(await getReplies(owner, root.id)).toEqual({ items: [], nextCursor: null })
  expect(await deleteComment(viewer, root.id)).toBeUndefined()
  expect(await getComments(owner, { postId })).toEqual({ items: [], nextCursor: null })
  expect(await getComments(viewer, { postId })).toEqual({ items: [], nextCursor: null })
})

it('[007-AC8] удаление родительского текста не удаляет ответ другого автора', async () => {
  const owner = await person('owner')
  const viewer = await person('viewer')
  const postId = await post(owner)
  const root = await createComment(owner, { postId }, { text: 'Корень' })
  if (typeof root === 'string') throw new Error(root)
  const reply = await createComment(viewer, { postId }, { text: 'Ответ', parentId: root.id })
  if (typeof reply === 'string') throw new Error(reply)
  expect(await deleteComment(owner, root.id)).toBeUndefined()
  expect(await prisma.comment.findUnique({ where: { id: root.id } })).toBeNull()
  expect(await getComments(viewer, { postId })).toMatchObject({
    items: [{ id: reply.id, parentId: null, text: 'Ответ' }],
  })
  expect(await prisma.comment.findUnique({ where: { id: reply.id } })).toMatchObject({
    text: 'Ответ',
    authorId: viewer,
  })
})
