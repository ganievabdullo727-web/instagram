import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { LiveEvent } from '@instagram/shared'
import { io as connect, type Socket } from 'socket.io-client'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import {
  createNotification,
  sendEvent,
  startEvents,
  type NewNotification,
} from '../src/modules/notifications/notifications.events.js'

const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
const path = '/api/notifications'

async function person(name: string, isPrivate = false) {
  const username = prefix + name
  const agent = request.agent(app)
  const { body, headers } = await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Demo', password: randomUUID() })
    .expect(201)
  const id: string = body.id
  if (isPrivate) await prisma.user.update({ where: { id }, data: { isPrivate } })
  const cookie = headers['set-cookie'][0].split(';')[0]
  return { agent, id, username, cookie }
}

type Person = Awaited<ReturnType<typeof person>>

// Так 007 и 009 вызывают запись: внутри транзакции своего действия.
function notify(input: NewNotification) {
  return prisma.$transaction((tx) => createNotification(tx, input))
}

async function getList(user: Person) {
  const { body } = await user.agent.get(path).expect(200)
  return body
}

function createMedia(ownerId: string, purpose: 'STORY' | 'REEL') {
  const file = { mimeType: 'video/mp4', fileName: randomUUID(), size: 1 }
  return prisma.media.create({ data: { ownerId, purpose, kind: 'VIDEO', ...file } })
}

const server = createServer(app)
const events = startEvents(server)
const clients: Socket[] = []

// Отдельное подключение одного окна. received копит всё, что пришло этому окну.
function openWindow(cookie: string) {
  const { port } = server.address() as AddressInfo
  const socket = connect(`http://127.0.0.1:${port}`, {
    path: '/api/socket.io',
    addTrailingSlash: false,
    extraHeaders: { cookie },
    forceNew: true,
    reconnection: false,
  })
  const received: LiveEvent[] = []
  socket.on('event', (event: LiveEvent) => received.push(event))
  clients.push(socket)
  return { socket, received }
}

async function openConnected(cookie: string) {
  const page = openWindow(cookie)
  await vi.waitFor(() => expect(page.socket.connected).toBe(true), 5000)
  return page
}

let reader: Person

beforeAll(async () => {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  reader = await person('reader')
})

afterAll(async () => {
  for (const el of clients) el.disconnect()
  await events.close()
  const mine = { username: { startsWith: prefix } }
  await prisma.story.deleteMany({ where: { author: mine } })
  await prisma.reel.deleteMany({ where: { author: mine } })
  await prisma.user.deleteMany({ where: mine })
  await prisma.$disconnect()
})

describe('012 notifications', () => {
  it('[012-AC1][012-AC2] лайки, комментарий и ответ приходят автору один раз', async () => {
    const author = await person('author')
    const post = await prisma.post.create({ data: { authorId: author.id } })
    const comment = await prisma.comment.create({
      data: { postId: post.id, authorId: author.id, text: 'Первый' },
    })
    const reply = await prisma.comment.create({
      data: { postId: post.id, authorId: reader.id, parentId: comment.id, text: 'Ответ' },
    })
    const storyFile = await createMedia(author.id, 'STORY')
    const story = await prisma.story.create({
      data: { authorId: author.id, mediaId: storyFile.id },
    })
    const reelFile = await createMedia(author.id, 'REEL')
    const reel = await prisma.reel.create({ data: { authorId: author.id, mediaId: reelFile.id } })
    const people = { recipientId: author.id, actorId: reader.id }
    const events: NewNotification[] = [
      { ...people, kind: 'POST_LIKE', postId: post.id },
      { ...people, kind: 'COMMENT_LIKE', postId: post.id, commentId: comment.id },
      { ...people, kind: 'STORY_LIKE', storyId: story.id },
      { ...people, kind: 'REEL_LIKE', reelId: reel.id },
      { ...people, kind: 'COMMENT', postId: post.id, commentId: comment.id },
      { ...people, kind: 'REPLY', postId: post.id, commentId: reply.id },
    ]
    for (const el of events) {
      await notify(el)
      await notify(el)
    }

    const list = await getList(author)
    expect(list.unreadCount).toBe(6)
    expect(list.items.map((el: { kind: string }) => el.kind)).toEqual(
      events.map((el) => el.kind).reverse(),
    )
    expect(list.items[5]).toEqual({
      id: expect.any(String),
      kind: 'POST_LIKE',
      actor: { id: reader.id, username: reader.username, fullName: 'Demo', avatarId: null },
      postId: post.id,
      storyId: null,
      reelId: null,
      media: null,
      createdAt: expect.any(String),
      read: false,
    })
    expect(list.items[3].storyId).toBe(story.id)
    expect(list.items[2]).toMatchObject({
      reelId: reel.id,
      media: { mediaId: reelFile.id, kind: 'VIDEO' },
    })

    const day = 24 * 60 * 60 * 1000
    await prisma.story.update({
      where: { id: story.id },
      data: { createdAt: new Date(Date.now() - day) },
    })
    expect((await getList(author)).items[3]).toMatchObject({ storyId: null, media: null })
  })

  it('[012-AC1][012-AC2] своё действие и откат не оставляют уведомления', async () => {
    const author = await person('self')
    const post = await prisma.post.create({ data: { authorId: author.id } })
    const event = { recipientId: author.id, kind: 'POST_LIKE' as const, postId: post.id }
    await notify({ ...event, actorId: author.id })

    const failed = prisma.$transaction(async (tx) => {
      await tx.postLike.create({ data: { userId: reader.id, postId: post.id } })
      await createNotification(tx, { ...event, actorId: reader.id })
      throw new Error('Откат')
    })
    await expect(failed).rejects.toThrow('Откат')
    expect(await getList(author)).toEqual({ items: [], nextCursor: null, unreadCount: 0 })
    expect(await prisma.postLike.count({ where: { postId: post.id } })).toBe(0)
  })

  it('[012-AC3][012-AC4] подписка, заявка и одобрение приходят через 003', async () => {
    const open = await person('open')
    const closed = await person('closed', true)
    await reader.agent.put('/api/follows/' + open.id).expect(204)
    await reader.agent.put('/api/follows/' + open.id).expect(204)
    await reader.agent.put('/api/follows/' + closed.id).expect(204)
    const openList = await getList(open)
    expect(openList).toMatchObject({ unreadCount: 1, items: [{ kind: 'FOLLOW' }] })
    const closedList = await getList(closed)
    expect(closedList).toMatchObject({ unreadCount: 1, items: [{ kind: 'FOLLOW_REQUEST' }] })

    const { body } = await closed.agent.get('/api/follow-requests').expect(200)
    await closed.agent.put('/api/follow-requests/' + body.items[0].id).expect(204)
    const mine = await getList(reader)
    expect(mine.items[0]).toMatchObject({ kind: 'REQUEST_ACCEPTED', actor: { id: closed.id } })

    // Владелец узнаёт о новом подписчике сразу и один раз, даже если подтвердил дважды.
    const ownerPage = await openConnected(closed.cookie)
    const next = await person('next')
    await next.agent.put('/api/follows/' + closed.id).expect(204)
    const { body: requests } = await closed.agent.get('/api/follow-requests').expect(200)
    await closed.agent.put('/api/follow-requests/' + requests.items[0].id).expect(204)
    await closed.agent.put('/api/follow-requests/' + requests.items[0].id).expect(204)
    const kinds = (await getList(closed)).items.map((el: { kind: string }) => el.kind)
    expect(kinds).toEqual(['FOLLOW', 'FOLLOW_REQUEST', 'FOLLOW', 'FOLLOW_REQUEST'])
    expect((await getList(closed)).items[0].actor.id).toBe(next.id)
    await vi.waitFor(() => expect(ownerPage.received).toHaveLength(2), 5000)
    expect(ownerPage.received[1]).toMatchObject({ kind: 'FOLLOW', actorId: next.id })
  })

  it('[012-AC5][012-AC9] двойное прочтение меняет одну запись', async () => {
    const author = await person('count')
    const post = await prisma.post.create({ data: { authorId: author.id } })
    const event = { recipientId: author.id, actorId: reader.id, postId: post.id }
    expect((await getList(author)).unreadCount).toBe(0)
    await notify({ ...event, kind: 'POST_LIKE' })
    expect((await getList(author)).unreadCount).toBe(1)

    await notify({ ...event, kind: 'COMMENT' })
    const [latest, first] = (await getList(author)).items
    await author.agent.patch(path + '/' + first.id + '/read').expect(204)
    const { readAt } = await prisma.notification.findUniqueOrThrow({ where: { id: first.id } })
    await author.agent.patch(path + '/' + first.id + '/read').expect(204)
    const again = await prisma.notification.findUniqueOrThrow({ where: { id: first.id } })
    expect(again.readAt).toEqual(readAt)
    expect(await getList(author)).toMatchObject({
      unreadCount: 1,
      items: [
        { id: latest.id, read: false },
        { id: first.id, read: true },
      ],
    })
  })

  it('[012-AC6] чужое уведомление закрыто, пост после отписки не раскрывается', async () => {
    const owner = await person('hidden', true)
    await prisma.follow.create({
      data: { ownerId: owner.id, followerId: reader.id, status: 'ACCEPTED' },
    })
    const post = await prisma.post.create({ data: { authorId: owner.id, caption: 'Секрет' } })
    await notify({
      recipientId: reader.id,
      actorId: owner.id,
      kind: 'REPLY',
      postId: post.id,
    })
    const before = await getList(reader)
    expect(before.items[0].postId).toBe(post.id)

    await owner.agent.patch(path + '/' + before.items[0].id + '/read').expect(404)
    await owner.agent.patch(path + '/' + randomUUID() + '/read').expect(404)
    await request(app).get(path).expect(401)
    expect((await getList(owner)).items).toEqual([])
    expect((await getList(reader)).unreadCount).toBe(before.unreadCount)

    await reader.agent.delete('/api/follows/' + owner.id).expect(204)
    const after = await getList(reader)
    expect(after.items[0]).toMatchObject({ kind: 'REPLY', postId: null })
    expect(JSON.stringify(after)).not.toContain(post.id)
  })

  it('[012-AC8] записи отдаются по 20 без повторов', async () => {
    const author = await person('pages')
    const start = Date.now() - 60_000
    await prisma.notification.createMany({
      data: Array.from({ length: 21 }, (_, index) => ({
        recipientId: author.id,
        actorId: reader.id,
        kind: 'FOLLOW' as const,
        createdAt: new Date(start + Math.floor(index / 2)),
      })),
    })
    const first = await getList(author)
    const next = await author.agent.get(path).query({ cursor: first.nextCursor }).expect(200)
    const items = [...first.items, ...next.body.items]
    expect(first).toMatchObject({ unreadCount: 21 })
    expect(first.items).toHaveLength(20)
    expect(new Set(items.map((el) => el.id)).size).toBe(21)
    expect(next.body.nextCursor).toBeNull()
  })

  it('[012-AC7] сигнал приходит в оба окна получателя и больше никому', async () => {
    const owner = await person('live')
    const [first, second] = [await openConnected(owner.cookie), await openConnected(owner.cookie)]
    const sender = await openConnected(reader.cookie)
    const start = Date.now()
    await reader.agent.put('/api/follows/' + owner.id).expect(204)
    await vi.waitFor(() => {
      expect(first.received).toHaveLength(1)
      expect(second.received).toHaveLength(1)
    }, 5000)
    expect(Date.now() - start).toBeLessThan(5000)
    expect(first.received[0]).toEqual({
      id: expect.any(String),
      kind: 'FOLLOW',
      actorId: reader.id,
      recipientId: owner.id,
      targetId: expect.any(String),
    })
    expect(sender.received).toEqual([])
    expect((await getList(owner)).unreadCount).toBe(1)

    await reader.agent.put('/api/follows/' + owner.id).expect(204)
    await expect(vi.waitFor(() => expect(first.received).toHaveLength(2), 500)).rejects.toThrow()
  })

  it('[012-AC7] без сеанса подключения нет, после выхода сигналы не приходят', async () => {
    const guest = openWindow('session=' + 'a'.repeat(64))
    const error = await new Promise<Error>((resolve) => guest.socket.once('connect_error', resolve))
    expect(error.message).toBe('UNAUTHORIZED')

    const owner = await person('exit')
    const page = await openConnected(owner.cookie)
    await owner.agent.post('/api/auth/logout').expect(204)
    const event = { id: randomUUID(), actorId: reader.id, targetId: owner.id }
    sendEvent({ ...event, kind: 'FOLLOW', recipientId: owner.id })
    await vi.waitFor(() => expect(page.socket.connected).toBe(false), 5000)
    expect(page.received).toEqual([])
  })

  it('[012-AC8] после разрыва пропущенное приходит из API один раз', async () => {
    const owner = await person('offline', true)
    const page = await openConnected(owner.cookie)
    page.socket.disconnect()
    await reader.agent.put('/api/follows/' + owner.id).expect(204)

    page.socket.connect()
    await vi.waitFor(() => expect(page.socket.connected).toBe(true), 5000)
    const missed = await getList(owner)
    expect(missed).toMatchObject({ unreadCount: 1, items: [{ kind: 'FOLLOW_REQUEST' }] })
    expect(await getList(owner)).toEqual(missed)
    expect(page.received).toEqual([])
  })
})
