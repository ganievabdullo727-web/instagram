import { randomUUID } from 'node:crypto'
import { createReadStream, readFileSync } from 'node:fs'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { canSeeContent } from '../src/modules/access/access.service.js'
import { login } from '../src/modules/account/account.service.js'
import { getMessages } from '../src/modules/direct/messages.service.js'
import { getComments } from '../src/modules/comments/comments.service.js'
import { mediaFolder } from '../src/modules/media/media.files.js'
import { deleteMediaFile, getMediaFile } from '../src/modules/media/media.service.js'
import { fillDatabase } from '../src/modules/seed/seed.service.js'

const group = 'a' + randomUUID().slice(0, 7)
const occupied = 'c' + randomUUID().slice(0, 7)
const copy = 'b' + randomUUID().slice(0, 7)
const password = randomUUID()

function testUsers(group: string) {
  return {
    id: {
      in: Array.from(
        { length: 10 },
        (_, index) => group + '-0000-4000-8000-0000000000' + (10 + index),
      ),
    },
    username: { in: Array.from({ length: 10 }, (_, index) => group + '.' + (index + 1)) },
  }
}

const users = testUsers(group)

async function account(number: number) {
  return prisma.user.findUniqueOrThrow({
    where: { username: group + '.' + number },
    select: { id: true, isPrivate: true },
  })
}

beforeAll(async () => {
  vi.stubEnv('SEED_PASSWORD', password)
  await fillDatabase(group)
})

afterAll(async () => {
  vi.unstubAllEnvs()
  const users = { OR: [testUsers(group), testUsers(copy), testUsers(occupied)] }
  const files = await prisma.media.findMany({ where: { owner: users }, select: { fileName: true } })
  await prisma.post.deleteMany({ where: { author: users } })
  await prisma.story.deleteMany({ where: { author: users } })
  await prisma.reel.deleteMany({ where: { author: users } })
  await prisma.user.deleteMany({ where: users })
  for (const el of files) await deleteMediaFile(el.fileName)
})

// Сравниваем содержимое и связи без UUID, имён файлов, хешей и точного времени.
async function examples(group: string) {
  const person = { select: { fullName: true } }
  const media = { select: { kind: true, purpose: true, size: true } }
  const rows = await prisma.user.findMany({
    where: testUsers(group),
    orderBy: { username: 'asc' },
    select: {
      fullName: true,
      isPrivate: true,
      following: { select: { owner: person, status: true } },
      media: { ...media, orderBy: { purpose: 'asc' } },
      posts: {
        orderBy: { caption: 'asc' },
        select: {
          caption: true,
          media: { select: { position: true, media } },
          comments: { select: { text: true, author: person } },
        },
      },
      stories: { select: { createdAt: true, media } },
      reels: { select: { caption: true, media } },
      firstConversations: {
        select: {
          secondUser: person,
          messages: { orderBy: { id: 'asc' }, select: { sender: person, text: true } },
        },
      },
    },
  })
  const start = new Date(Date.now() - 24 * 60 * 60 * 1000)
  return rows.map((el) => ({
    ...el,
    stories: el.stories.map((item) => ({ media: item.media, active: item.createdAt > start })),
  }))
}

describe('010 seed', () => {
  it('[010-AC1][010-AC4] десять разных аккаунтов входят с паролем из окружения', async () => {
    const accounts = await prisma.user.findMany({
      where: users,
      select: { id: true, username: true },
    })
    expect(accounts).toHaveLength(10)
    for (const el of accounts) {
      const session = await login({ login: el.username, password }, '127.0.0.1')
      if (typeof session === 'string') throw new Error(session)
      expect(session.user.id).toBe(el.id)
    }
  })

  it('[010-AC4] без пароля заполнение не начинается', async () => {
    vi.stubEnv('SEED_PASSWORD', undefined)
    try {
      await expect(fillDatabase(group)).rejects.toThrow('SEED_PASSWORD')
    } finally {
      vi.stubEnv('SEED_PASSWORD', password)
    }
  })

  it('[010-AC3] доступ к закрытому профилю есть только после одобрения', async () => {
    const owner = await account(1)
    const follower = await account(2)
    const pending = await account(3)
    expect(owner.isPrivate).toBe(true)
    expect(follower.isPrivate).toBe(false)
    expect(await canSeeContent(pending.id, follower.id)).toBe(true)
    expect(await canSeeContent(follower.id, owner.id)).toBe(true)
    expect(await canSeeContent(pending.id, owner.id)).toBe(false)
    const links = await prisma.follow.findMany({
      where: { ownerId: owner.id },
      select: { followerId: true, status: true },
      orderBy: { followerId: 'asc' },
    })
    expect(links).toEqual([
      { followerId: follower.id, status: 'ACCEPTED' },
      { followerId: pending.id, status: 'PENDING' },
    ])
  })

  it('[010-AC1] подписчик открывает файлы и видит комментарий, заявка доступа не даёт', async () => {
    const owner = await account(1)
    const follower = await account(2)
    const pending = await account(3)
    const files = await prisma.media.findMany({
      where: { ownerId: owner.id },
      include: { postMedia: { include: { post: true } }, story: true, reel: true },
    })
    expect(files).toHaveLength(3)
    for (const el of files) {
      const file = await getMediaFile(follower.id, el.id)
      if (typeof file === 'string') throw new Error(file)
      let size = 0
      for await (const chunk of createReadStream(file.path)) size += chunk.length
      expect(size).toBeGreaterThan(0)
      expect(size).toBe(el.size)
      expect(await getMediaFile(pending.id, el.id)).toBe('NOT_FOUND')
    }
    const post = files.find((el) => el.purpose === 'POST')?.postMedia?.post
    if (!post) throw new Error('Нет поста')
    expect(post.authorId).toBe(owner.id)
    expect(files.find((el) => el.purpose === 'STORY')?.story?.authorId).toBe(owner.id)
    expect(files.find((el) => el.kind === 'VIDEO')?.reel?.authorId).toBe(owner.id)
    expect(await getComments(follower.id, { postId: post.id })).toMatchObject({
      items: [{ author: { id: follower.id }, text: 'Красивый кадр!' }],
    })
  })

  it('[010-AC1] участники читают оба сообщения, посторонний не видит историю', async () => {
    const other = await account(10)
    const chats = await prisma.conversation.findMany({ where: { firstUser: users } })
    expect(chats).toHaveLength(2)
    for (const el of chats) {
      if (!el.firstUserId || !el.secondUserId) throw new Error('Чат без участников')
      const first = await getMessages(el.firstUserId, el.id)
      if (typeof first === 'string') throw new Error(first)
      expect(first.items).toMatchObject([
        { senderId: el.secondUserId },
        { senderId: el.firstUserId },
      ])
      expect(await getMessages(el.secondUserId, el.id)).toEqual(first)
      expect(await getMessages(other.id, el.id)).toBe('NOT_FOUND')
    }
  })

  it('[010-AC2] два набора совпадают по авторам, текстам, связям и срокам Stories', async () => {
    await fillDatabase(copy)
    const first = await examples(group)
    expect(await examples(copy)).toEqual(first)
    expect(first.find((el) => el.fullName === 'Мира')?.stories).toMatchObject([{ active: true }])
    expect(first.find((el) => el.fullName === 'Тимур')?.stories).toMatchObject([{ active: false }])
  })

  it('[010-AC5] при совпадении ID не меняет автора и текст чужой записи', async () => {
    const author = await account(4)
    const post = await prisma.post.create({
      data: {
        id: occupied + '-0000-4000-8000-000000000020',
        authorId: author.id,
        caption: 'Запись пользователя',
      },
    })
    await expect(fillDatabase(occupied)).rejects.toThrow('Конфликт ID')
    expect(await prisma.post.findUnique({ where: { id: post.id } })).toEqual(post)
    expect(await prisma.postMedia.count({ where: { postId: post.id } })).toBe(0)
    expect(await prisma.comment.count({ where: { postId: post.id } })).toBe(0)
  })

  it('[010-AC5] повтор сохраняет ручной пост, файлы и связи без дублей', async () => {
    const owner = await account(1)
    const post = await prisma.post.create({
      data: { authorId: owner.id, caption: 'Мой пост', hideLikes: true },
    })
    const before = await examples(group)
    const files = await prisma.media.findMany({ where: { owner: users }, orderBy: { id: 'asc' } })

    const reel = files.find((el) => el.purpose === 'REEL')
    if (!reel) throw new Error('Нет файла Reel')
    const path = mediaFolder + reel.fileName
    const bytes = readFileSync(path)
    await deleteMediaFile(reel.fileName)

    await fillDatabase(group)

    expect(readFileSync(path)).toEqual(bytes)
    expect(await prisma.post.findUnique({ where: { id: post.id } })).toEqual(post)
    expect(await examples(group)).toEqual(before)
    expect(
      await prisma.media.findMany({ where: { owner: users }, orderBy: { id: 'asc' } }),
    ).toEqual(files)
  })
})
