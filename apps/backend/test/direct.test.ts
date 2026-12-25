import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { getMediaFile } from '../src/modules/media/media.service.js'

const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
const password = randomUUID()

async function person(name: string, isPrivate = false) {
  const username = prefix + name
  const agent = request.agent(app)
  const { body } = await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Demo', password })
    .expect(201)
  const id: string = body.id
  if (isPrivate) await prisma.user.update({ where: { id }, data: { isPrivate } })
  return { agent, id, username }
}

type Person = Awaited<ReturnType<typeof person>>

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
  anna = await person('anna')
  boris = await person('boris')
  stranger = await person('stranger')
})

afterAll(async () => {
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

  it.todo(
    '[011-AC15] сообщение и вложение пропали у обоих, в том числе у собеседника, который был не в сети, и не вернулись после перезагрузки, чужое сообщение отменить нельзя',
  )
})
