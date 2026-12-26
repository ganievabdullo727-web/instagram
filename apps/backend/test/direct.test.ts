import { randomUUID } from 'node:crypto'
import { once } from 'node:events'
import { createServer } from 'node:http'
import type { AddressInfo } from 'node:net'
import type { CallEvent, LiveEvent, PresenceEvent, TypingEvent } from '@instagram/shared'
import { io as connect, type Socket } from 'socket.io-client'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { startDirectEvents } from '../src/modules/direct/direct.events.js'
import { getMediaFile } from '../src/modules/media/media.service.js'
import { startEvents } from '../src/modules/notifications/notifications.events.js'

const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
const password = randomUUID()
const server = createServer(app)
const events = startEvents(server)
startDirectEvents(events)
const clients: Socket[] = []

async function person(name: string, isPrivate = false) {
  const username = prefix + name
  const agent = request.agent(app)
  const { body, headers } = await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Demo', password })
    .expect(201)
  const id: string = body.id
  const cookie = headers['set-cookie'][0].split(';')[0]
  if (isPrivate) await prisma.user.update({ where: { id }, data: { isPrivate } })
  return { agent, id, username, cookie }
}

type Person = Awaited<ReturnType<typeof person>>

// Открытая вкладка: что пришло по Socket.IO.
async function openTab(user: Person) {
  const { port } = server.address() as AddressInfo
  const socket = connect(`http://127.0.0.1:${port}`, {
    path: '/api/socket.io',
    addTrailingSlash: false,
    extraHeaders: { cookie: user.cookie },
    forceNew: true,
    reconnection: false,
  })
  const received: LiveEvent[] = []
  const presence: PresenceEvent[] = []
  const typing: TypingEvent[] = []
  socket.on('event', (event: LiveEvent) => received.push(event))
  socket.on('presence', (event: PresenceEvent) => presence.push(event))
  socket.on('typing', (event: TypingEvent) => typing.push(event))
  clients.push(socket)
  await vi.waitFor(() => expect(socket.connected).toBe(true), 5000)
  return { socket, received, presence, typing }
}

async function write(user: Person, path: string, text: string) {
  const { body } = await user.agent
    .post(path + '/messages')
    .send({ text })
    .expect(201)
  return body.id as string
}

async function openChat(from: Person, to: Person) {
  const { body } = await from.agent.post('/api/direct').send({ userId: to.id }).expect(201)
  return '/api/direct/' + body.id
}

async function acceptFollow(owner: Person, follower: Person) {
  await follower.agent.put('/api/follows/' + owner.id).expect(204)
  const { body } = await owner.agent.get('/api/follow-requests').expect(200)
  await owner.agent.put('/api/follow-requests/' + body.items[0].id).expect(204)
}

function setPrivacy(owner: Person, isPrivate: boolean) {
  return owner.agent.patch('/api/me/profile').send({
    username: owner.username,
    fullName: 'Demo',
    avatarId: null,
    bio: '',
    website: '',
    gender: null,
    isPrivate,
  })
}

let anna: Person
let boris: Person
let stranger: Person

beforeAll(async () => {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  anna = await person('anna')
  boris = await person('boris')
  stranger = await person('stranger')
})

afterAll(async () => {
  for (const el of clients) el.disconnect()
  await events.close()
  const mine = { username: { startsWith: prefix } }
  await prisma.conversation.deleteMany({ where: { firstUser: mine } })
  await prisma.user.deleteMany({ where: mine })
  await prisma.$disconnect()
})

describe('011 direct', () => {
  it('[011-AC1][011-AC2] оба видят один диалог и историю после повторного входа', async () => {
    const first = anna.agent.post('/api/direct').send({ userId: boris.id })
    const second = boris.agent.post('/api/direct').send({ userId: anna.id })
    const [mine, theirs] = [await first.expect(201), await second.expect(201)]
    expect(theirs.body.id).toBe(mine.body.id)
    expect(mine.body).toEqual({
      title: null,
      members: [],
      isAdmin: false,
      id: expect.any(String),
      user: { id: boris.id, username: boris.username, fullName: 'Demo', avatarId: null },
      lastMessage: null,
      unreadCount: 0,
      online: false,
      canSend: true,
    })

    const path = '/api/direct/' + mine.body.id
    const sent = await anna.agent
      .post(path + '/messages')
      .send({ text: 'Привет 👋' })
      .expect(201)
    expect(sent.body).toMatchObject({ senderId: anna.id, text: 'Привет 👋', readAt: null })

    const again = request.agent(app)
    await again.post('/api/auth/login').send({ login: boris.username, password }).expect(200)
    const history = await again.get(path + '/messages').expect(200)
    expect(history.body).toEqual({ items: [sent.body], nextCursor: null })
    const list = await again.get('/api/direct').expect(200)
    expect(list.body.items).toHaveLength(1)
    expect(list.body.items[0]).toMatchObject({
      id: mine.body.id,
      user: { id: anna.id },
      lastMessage: { id: sent.body.id },
      unreadCount: 1,
      canSend: true,
    })

    await anna.agent.post('/api/direct').send({ userId: anna.id }).expect(400)
    await anna.agent.post('/api/direct').send({ userId: anna.id.toUpperCase() }).expect(400)
    await anna.agent
      .post('/api/direct')
      .send({ userId: [boris.id, stranger.id] })
      .expect(400)
    await anna.agent.post('/api/direct').send({ userId: randomUUID() }).expect(404)
  })

  it('[011-AC1] диалоги и сообщения отдаются по 20 без повторов', async () => {
    const reader = await person('reader')
    const path = await openChat(reader, anna)
    const conversationId = path.slice('/api/direct/'.length)
    const start = Date.now() - 60_000
    const numbers = Array.from({ length: 21 }, (_, index) => index)
    await prisma.message.createMany({
      data: numbers.map((el) => ({
        conversationId,
        senderId: reader.id,
        text: 'Сообщение ' + el,
        createdAt: new Date(start + Math.floor(el / 2)),
      })),
    })
    const first = await reader.agent.get(path + '/messages').expect(200)
    const next = await reader.agent
      .get(path + '/messages')
      .query({ cursor: first.body.nextCursor })
      .expect(200)
    const messages = [...first.body.items, ...next.body.items]
    expect(first.body.items).toHaveLength(20)
    expect(new Set(messages.map((el) => el.id)).size).toBe(21)
    expect(next.body.nextCursor).toBeNull()

    const users = numbers.map((el) => ({
      id: randomUUID(),
      username: prefix + 'list' + el,
      email: prefix + 'list' + el + '@example.test',
      fullName: 'Demo',
      passwordHash: 'x',
    }))
    await prisma.user.createMany({ data: users })
    await prisma.conversation.createMany({
      data: users.map((el, index) => {
        const [firstUserId, secondUserId] = [el.id, stranger.id].sort()
        return { firstUserId, secondUserId, updatedAt: new Date(start + Math.floor(index / 2)) }
      }),
    })
    const page = await stranger.agent.get('/api/direct').expect(200)
    const rest = await stranger.agent
      .get('/api/direct')
      .query({ cursor: page.body.nextCursor })
      .expect(200)
    const chats = [...page.body.items, ...rest.body.items]
    expect(page.body.items).toHaveLength(20)
    expect(new Set(chats.map((el) => el.id)).size).toBe(21)
  })

  it('[011-AC4][011-AC5][011-AC6] закрытому профилю пишет только одобренный подписчик', async () => {
    const closed = await person('closed', true)
    const write = () => anna.agent.post('/api/direct').send({ userId: closed.id })
    expect((await write().expect(403)).body.code).toBe('CHAT_BLOCKED')

    await anna.agent.put('/api/follows/' + closed.id).expect(204)
    await write().expect(403)
    const { body } = await closed.agent.get('/api/follow-requests').expect(200)
    await closed.agent.delete('/api/follow-requests/' + body.items[0].id).expect(204)
    await write().expect(403)
    expect(await prisma.conversation.count({ where: { firstUserId: closed.id } })).toBe(0)
    expect(await prisma.conversation.count({ where: { secondUserId: closed.id } })).toBe(0)

    await acceptFollow(closed, anna)
    const path = await openChat(anna, closed)
    await anna.agent
      .post(path + '/messages')
      .send({ text: 'Привет' })
      .expect(201)
  })

  it('[011-AC3] посторонний не получает диалог, сообщения и вложение', async () => {
    const path = await openChat(anna, boris)
    // Файл на диск не пишется: выдачу по HTTP проверяют тесты 013.
    const file = { mimeType: 'image/png', fileName: randomUUID(), size: 1 }
    const photo = await prisma.media.create({
      data: { ownerId: anna.id, purpose: 'MESSAGE', kind: 'IMAGE', ...file },
    })
    const mediaId = photo.id
    const foreign = await boris.agent
      .post(path + '/messages')
      .send({ mediaId })
      .expect(404)
    expect(foreign.body.code).toBe('NOT_FOUND')
    const sent = await anna.agent
      .post(path + '/messages')
      .send({ mediaId })
      .expect(201)
    expect(sent.body).toMatchObject({ mediaId, mediaKind: 'IMAGE', text: '' })
    expect(await getMediaFile(boris.id, mediaId)).toMatchObject({ mimeType: 'image/png' })

    await stranger.agent.get(path).expect(404)
    await stranger.agent.get(path + '/messages').expect(404)
    await stranger.agent
      .post(path + '/messages')
      .send({ text: 'Привет' })
      .expect(404)
    await stranger.agent.get('/api/media/' + mediaId).expect(404)
    await request(app).get(path).expect(401)
    const list = await stranger.agent.get('/api/direct').expect(200)
    const id = path.slice('/api/direct/'.length)
    expect(list.body.items.find((el: { id: string }) => el.id === id)).toBeUndefined()
  })

  it('[011-AC7][011-AC8][011-AC9] отписка блокирует обоих, история остаётся', async () => {
    const closed = await person('blocked', true)
    await acceptFollow(closed, boris)
    const path = await openChat(boris, closed)
    const sent = await boris.agent
      .post(path + '/messages')
      .send({ text: 'До отписки' })
      .expect(201)

    await boris.agent.delete('/api/follows/' + closed.id).expect(204)
    for (const el of [boris, closed]) {
      const refused = await el.agent
        .post(path + '/messages')
        .send({ text: 'Нет' })
        .expect(403)
      expect(refused.body.code).toBe('CHAT_BLOCKED')
      const history = await el.agent.get(path + '/messages').expect(200)
      expect(history.body.items).toEqual([sent.body])
      expect((await el.agent.get(path).expect(200)).body.canSend).toBe(false)
    }
    expect(await openChat(boris, closed)).toBe(path)

    await boris.agent.put('/api/follows/' + closed.id).expect(204)
    await boris.agent
      .post(path + '/messages')
      .send({ text: 'Заявка' })
      .expect(403)
    const { body } = await closed.agent.get('/api/follow-requests').expect(200)
    await closed.agent.put('/api/follow-requests/' + body.items[0].id).expect(204)
    await boris.agent
      .post(path + '/messages')
      .send({ text: 'Одобрено' })
      .expect(201)

    await boris.agent.delete('/api/follows/' + closed.id).expect(204)
    await setPrivacy(closed, false).expect(204)
    await boris.agent
      .post(path + '/messages')
      .send({ text: 'Открыт' })
      .expect(201)
    expect(await prisma.follow.count({ where: { ownerId: closed.id } })).toBe(0)
  })

  it('[006-AC12][011-AC1] пост отправляется ссылкой без данных закрытого автора', async () => {
    const author = await person('author', true)
    const post = await prisma.post.create({ data: { authorId: author.id, caption: 'Секрет' } })
    const path = await openChat(anna, boris)
    const send = () => anna.agent.post(path + '/messages').send({ postId: post.id })
    expect((await send().expect(404)).body.code).toBe('NOT_FOUND')

    await acceptFollow(author, anna)
    const sent = await send().expect(201)
    expect(sent.body).toMatchObject({ postId: post.id, text: '', mediaId: null })
    const received = await boris.agent.get(path + '/messages').expect(200)
    expect(received.body.items[0]).toEqual(sent.body)
    const text = JSON.stringify(received.body.items[0])
    for (const el of ['Секрет', author.id, author.username]) expect(text).not.toContain(el)

    await prisma.post.update({ where: { id: post.id }, data: { archivedAt: new Date() } })
    await send().expect(404)
    await prisma.post.update({ where: { id: post.id }, data: { archivedAt: null } })
    await anna.agent.delete('/api/follows/' + author.id).expect(204)
    await send().expect(404)
    await anna.agent
      .post(path + '/messages')
      .send({ postId: randomUUID() })
      .expect(404)
  })

  it('[011-AC13][011-AC14][011-AC17] доставка не считается прочтением, счётчик считает диалоги', async () => {
    const [olga, pavel, roman] = [
      await person('olga'),
      await person('pavel'),
      await person('roman'),
    ]
    const first = await openChat(pavel, olga)
    const second = await openChat(roman, olga)
    const page = await openTab(olga)
    const sender = await openTab(pavel)
    await write(pavel, first, 'Раз')
    await write(pavel, first, 'Два')
    await write(roman, second, 'Три')
    await vi.waitFor(() => expect(page.received).toHaveLength(3), 5000)

    const list = await olga.agent.get('/api/direct').expect(200)
    expect(list.body.unreadCount).toBe(2)
    const before = await pavel.agent.get(first + '/messages').expect(200)
    expect(before.body.items.map((el: { readAt: string | null }) => el.readAt)).toEqual([
      null,
      null,
    ])
    expect((await pavel.agent.get('/api/direct').expect(200)).body.unreadCount).toBe(0)

    await stranger.agent.put(first + '/read').expect(404)
    await pavel.agent.put(first + '/read').expect(204)
    expect((await olga.agent.get('/api/direct').expect(200)).body.unreadCount).toBe(2)
    await olga.agent.put(first + '/read').expect(204)
    await olga.agent.put(first + '/read').expect(204)
    expect((await olga.agent.get('/api/direct').expect(200)).body.unreadCount).toBe(1)
    const after = await pavel.agent.get(first + '/messages').expect(200)
    for (const el of after.body.items) expect(el.readAt).toEqual(expect.any(String))
    await vi.waitFor(() => expect(sender.received).toHaveLength(1), 5000)
    expect(sender.received[0]).toMatchObject({ kind: 'MESSAGE_READ', actorId: olga.id })
    expect((await olga.agent.get('/api/notifications').expect(200)).body.unreadCount).toBe(0)
  })

  it('[011-AC15] отмена убирает сообщение и вложение у обоих, чужое отменить нельзя', async () => {
    const [olga, pavel] = [await person('undo1'), await person('undo2')]
    const path = await openChat(olga, pavel)
    const photo = await prisma.media.create({
      data: {
        ownerId: olga.id,
        purpose: 'MESSAGE',
        kind: 'IMAGE',
        mimeType: 'image/png',
        fileName: randomUUID(),
        size: 1,
      },
    })
    const kept = await write(olga, path, 'Остаётся')
    const sent = await olga.agent
      .post(path + '/messages')
      .send({ mediaId: photo.id })
      .expect(201)
    const messagePath = '/api/messages/' + sent.body.id
    await pavel.agent.delete(messagePath).expect(404)
    await stranger.agent.delete(messagePath).expect(404)

    const page = await openTab(pavel)
    await olga.agent.delete(messagePath).expect(204)
    await olga.agent.delete(messagePath).expect(404)
    await vi.waitFor(() => expect(page.received).toHaveLength(1), 5000)
    expect(page.received[0]).toMatchObject({ kind: 'MESSAGE_DELETED', actorId: olga.id })
    for (const el of [olga, pavel]) {
      const history = await el.agent.get(path + '/messages').expect(200)
      expect(history.body.items.map((item: { id: string }) => item.id)).toEqual([kept])
      expect((await el.agent.get(path).expect(200)).body.lastMessage.id).toBe(kept)
      await el.agent.get('/api/media/' + photo.id).expect(404)
    }
    expect(await prisma.media.count({ where: { id: photo.id } })).toBe(0)
  })

  it('[011-AC11] реакция видна обоим у выбранного сообщения', async () => {
    const [olga, pavel] = [await person('react1', true), await person('react2')]
    await acceptFollow(olga, pavel)
    const path = await openChat(pavel, olga)
    const next = await write(pavel, path, 'Соседнее')
    const chosen = await write(pavel, path, 'Выбранное')
    const page = await openTab(pavel)
    const reaction = '/api/messages/' + chosen + '/reaction'
    await olga.agent.put(reaction).send({ emoji: '👍' }).expect(204)
    await olga.agent.put(reaction).send({ emoji: '❤️' }).expect(204)
    await vi.waitFor(() => expect(page.received).toHaveLength(2), 5000)
    expect(page.received[0]).toMatchObject({ kind: 'REACTION', actorId: olga.id })
    for (const el of [olga, pavel]) {
      const { body } = await el.agent.get(path + '/messages').expect(200)
      expect(body.items[0]).toMatchObject({
        id: chosen,
        reactions: [{ userId: olga.id, emoji: '❤️' }],
      })
      expect(body.items[1]).toMatchObject({ id: next, reactions: [] })
    }
    await stranger.agent.put(reaction).send({ emoji: '👍' }).expect(404)
    await stranger.agent.delete(reaction).expect(404)
    await olga.agent.put(reaction).send({ emoji: 'привет' }).expect(400)

    // После отписки реакцией нельзя обойти запрет, а убрать свою можно.
    await pavel.agent.delete('/api/follows/' + olga.id).expect(204)
    const refused = await pavel.agent.put(reaction).send({ emoji: '👍' }).expect(403)
    expect(refused.body.code).toBe('CHAT_BLOCKED')
    await olga.agent.delete(reaction).expect(204)
    const { body } = await pavel.agent.get(path + '/messages').expect(200)
    expect(body.items[0].reactions).toEqual([])
  })

  it('[011-AC12] присутствие гаснет после закрытия последней вкладки', async () => {
    const [olga, pavel] = [await person('tab1'), await person('tab2')]
    const path = await openChat(olga, pavel)
    const page = await openTab(olga)
    const outsider = await openTab(stranger)
    const isOnline = async () => (await olga.agent.get(path).expect(200)).body.online
    expect(await isOnline()).toBe(false)

    const first = await openTab(pavel)
    const second = await openTab(pavel)
    await vi.waitFor(() => expect(page.presence).toHaveLength(2), 5000)
    expect(page.presence[1]).toEqual({ userId: pavel.id, online: true })
    expect(await isOnline()).toBe(true)

    first.socket.disconnect()
    await vi.waitFor(
      () => expect(events.sockets.adapter.rooms.get('user:' + pavel.id)?.size).toBe(1),
      5000,
    )
    expect(await isOnline()).toBe(true)
    second.socket.disconnect()
    await vi.waitFor(() => expect(page.presence).toHaveLength(3), 5000)
    expect(page.presence[2]).toEqual({ userId: pavel.id, online: false })
    expect(await isOnline()).toBe(false)
    expect(outsider.presence).toEqual([])
  })

  it('[011-AC16][011-AC3] «печатает…» видит только собеседник', async () => {
    const [olga, pavel] = [await person('type1', true), await person('type2')]
    await acceptFollow(olga, pavel)
    const path = await openChat(pavel, olga)
    const conversationId = path.slice('/api/direct/'.length)
    const page = await openTab(olga)
    const writer = await openTab(pavel)
    const outsider = await openTab(stranger)
    outsider.socket.emit('typing', conversationId)
    outsider.socket.emit('typing', { wrong: true })
    writer.socket.emit('typing', conversationId)
    await vi.waitFor(() => expect(page.typing).toHaveLength(1), 5000)
    expect(page.typing[0]).toEqual({ conversationId, userId: pavel.id })
    expect(writer.typing).toEqual([])
    expect(outsider.typing).toEqual([])

    await pavel.agent.delete('/api/follows/' + olga.id).expect(204)
    writer.socket.emit('typing', conversationId)
    // Сигнал обрабатывается до запроса ниже, поэтому отсутствие ответа проверяется после паузы.
    await new Promise((resolve) => setTimeout(resolve, 300))
    expect(page.typing).toHaveLength(1)
  })

  it('[011] звонок слышит только собеседник, который может писать', async () => {
    const [olga, pavel] = [await person('call1', true), await person('call2')]
    await acceptFollow(olga, pavel)
    const path = await openChat(pavel, olga)
    const ring = {
      conversationId: path.slice('/api/direct/'.length),
      callId: randomUUID(),
      kind: 'RING',
      video: true,
    }
    const caller = await openTab(pavel)
    const outsider = await openTab(stranger)
    const listen = (tab: { socket: Socket }) => {
      const calls: CallEvent[] = []
      tab.socket.on('call', (event: CallEvent) => calls.push(event))
      return calls
    }
    const callerCalls = listen(caller)
    const outsiderCalls = listen(outsider)

    // Собеседника нет в сети: звонящий узнаёт сразу.
    caller.socket.emit('call', ring)
    await vi.waitFor(() => expect(callerCalls).toHaveLength(1), 5000)
    expect(callerCalls[0]).toMatchObject({ kind: 'UNAVAILABLE', callId: ring.callId })

    const first = await openTab(olga)
    const second = await openTab(olga)
    const [firstCalls, secondCalls] = [listen(first), listen(second)]
    outsider.socket.emit('call', ring)
    outsider.socket.emit('call', { wrong: true })
    caller.socket.emit('call', { ...ring, data: 'x'.repeat(100_001) })
    caller.socket.emit('call', ring)
    await vi.waitFor(() => expect([...firstCalls, ...secondCalls]).toHaveLength(2), 5000)
    expect(firstCalls[0]).toMatchObject({ ...ring, user: { id: pavel.id } })

    // Ответили в одной вкладке: вторая перестаёт звонить.
    first.socket.emit('call', { ...ring, kind: 'ACCEPT' })
    await vi.waitFor(() => expect(secondCalls).toHaveLength(2), 5000)
    expect(secondCalls[1].kind).toBe('TAKEN')
    await vi.waitFor(() => expect(callerCalls).toHaveLength(2), 5000)
    expect(callerCalls[1]).toMatchObject({ kind: 'ACCEPT', user: { id: olga.id } })
    expect(firstCalls).toHaveLength(1)

    // Без права писать нельзя и звонить.
    await pavel.agent.delete('/api/follows/' + olga.id).expect(204)
    caller.socket.emit('call', { ...ring, callId: randomUUID() })
    await vi.waitFor(() => expect(callerCalls).toHaveLength(3), 5000)
    expect(callerCalls[2].kind).toBe('UNAVAILABLE')
    expect(firstCalls).toHaveLength(1)
    expect(outsiderCalls).toEqual([])
  })

  it('[011] заметку 24 часа видят только взаимные подписки, без обновления страницы', async () => {
    const [olga, pavel, oneWay] = [
      await person('note1'),
      await person('note2'),
      await person('note3'),
    ]
    await pavel.agent.put('/api/follows/' + olga.id).expect(204)
    await olga.agent.put('/api/follows/' + pavel.id).expect(204)
    await oneWay.agent.put('/api/follows/' + olga.id).expect(204)
    const page = await openTab(pavel)
    const other = await openTab(oneWay)
    let signals = 0
    page.socket.on('note', () => (signals += 1))
    other.socket.on('note', () => (signals += 100))

    await request(app).get('/api/direct/notes').expect(401)
    for (const text of ['', '   ', 'а'.repeat(61)]) {
      await olga.agent.put('/api/direct/notes').send({ text }).expect(400)
    }
    await olga.agent.put('/api/direct/notes').send({ text: 'Первая' }).expect(200)
    const { body: note } = await olga.agent
      .put('/api/direct/notes')
      .send({ text: ' Утро в горах 🏔️ ' })
      .expect(200)
    expect(note).toMatchObject({ text: 'Утро в горах 🏔️', user: { id: olga.id } })
    const life = Date.parse(note.expiresAt) - Date.now()
    expect(life).toBeGreaterThan(23 * 60 * 60 * 1000)
    expect(life).toBeLessThanOrEqual(24 * 60 * 60 * 1000)
    await vi.waitFor(() => expect(signals).toBe(2), 5000)

    const getNotes = async (el: Person) =>
      (await el.agent.get('/api/direct/notes').expect(200)).body
    expect(await getNotes(olga)).toEqual({ own: note, items: [] })
    expect(await getNotes(pavel)).toEqual({ own: null, items: [note] })
    expect(await getNotes(oneWay)).toEqual({ own: null, items: [] })

    await prisma.previewNote.update({
      where: { userId: olga.id },
      data: { expiresAt: new Date(Date.now() - 1) },
    })
    expect(await getNotes(pavel)).toEqual({ own: null, items: [] })
    await olga.agent.put('/api/direct/notes').send({ text: 'Снова' }).expect(200)
    await olga.agent.delete('/api/direct/notes').expect(204)
    expect(await getNotes(olga)).toEqual({ own: null, items: [] })
    await vi.waitFor(() => expect(signals).toBe(4), 5000)
  })

  it('[011] заметка хранит музыку и сообщает упомянутому другу', async () => {
    const [olga, pavel, oneWay] = [
      await person('song1'),
      await person('song2'),
      await person('song3'),
    ]
    await pavel.agent.put('/api/follows/' + olga.id).expect(204)
    await olga.agent.put('/api/follows/' + pavel.id).expect(204)
    await olga.agent.put('/api/follows/' + oneWay.id).expect(204)
    const mentions: string[] = []
    for (const el of [pavel, oneWay]) {
      const page = await openTab(el)
      page.socket.on('mention', (event) => mentions.push(el.id + ' ' + event.username))
    }
    const save = (body: object) => olga.agent.put('/api/direct/notes').send(body)
    await save({ text: '', track: 'unknown' }).expect(400)
    await save({ text: 'а'.repeat(58), track: 'neon' }).expect(400)
    // Имя без взаимной подписки остаётся текстом: этот человек заметку не видит.
    const text = '@' + pavel.username + ' привет'
    expect((await save({ text, track: 'neon' }).expect(200)).body).toMatchObject({
      text,
      track: 'neon',
    })
    await vi.waitFor(() => expect(mentions).toEqual([pavel.id + ' ' + olga.username]), 5000)
    await save({ text: '@' + oneWay.username, track: null }).expect(200)
    const { body } = await save({ text: '', track: 'rain' }).expect(200)
    expect(body).toMatchObject({ text: '', track: 'rain' })
    const seen = await pavel.agent.get('/api/direct/notes').expect(200)
    expect(seen.body.items).toEqual([body])
    expect(mentions).toHaveLength(1)
  })

  it('[011] снимок открывается один раз и только собеседником', async () => {
    const [olga, pavel] = [await person('snap1'), await person('snap2')]
    const path = await openChat(olga, pavel)
    const createMedia = (kind: 'IMAGE' | 'AUDIO') =>
      prisma.media.create({
        data: {
          ownerId: olga.id,
          purpose: 'MESSAGE',
          kind,
          mimeType: 'image/png',
          fileName: randomUUID(),
          size: 1,
        },
      })
    const send = (body: object) => olga.agent.post(path + '/messages').send(body)
    await send({ text: 'Привет', snapshot: true }).expect(400)
    await send({ mediaId: (await createMedia('AUDIO')).id, snapshot: true }).expect(400)
    const photo = await createMedia('IMAGE')
    const { body: sent } = await send({ mediaId: photo.id, snapshot: true }).expect(201)
    expect(sent).toMatchObject({ snapshot: 'NEW', text: '', mediaId: photo.id })

    const view = '/api/messages/' + sent.id + '/view'
    const page = await openTab(olga)
    await olga.agent.put(view).expect(404)
    await stranger.agent.put(view).expect(404)
    await pavel.agent.put(view).expect(204)
    await pavel.agent.put(view).expect(404)
    await vi.waitFor(() => expect(page.received).toHaveLength(1), 5000)
    for (const el of [olga, pavel]) {
      const { body } = await el.agent.get(path + '/messages').expect(200)
      expect(body.items[0]).toMatchObject({ snapshot: 'VIEWED', text: '', mediaId: null })
      await el.agent.get('/api/media/' + photo.id).expect(404)
    }
    expect(await prisma.media.count({ where: { id: photo.id } })).toBe(0)

    // Обычное фото одним просмотром не удаляется.
    const { body: usual } = await send({ mediaId: (await createMedia('IMAGE')).id }).expect(201)
    expect(usual.snapshot).toBeNull()
    await pavel.agent.put('/api/messages/' + usual.id + '/view').expect(404)
  })
})
