import { afterAll, beforeAll, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { addMedia, person, removePeople, type Person } from './person.js'

let anna: Person
let boris: Person
let vera: Person
let chat = ''

async function send(from: Person, conversationId: string, data: object) {
  const { body } = await from.agent
    .post(`/api/direct/${conversationId}/messages`)
    .send(data)
    .expect(201)
  return body
}

async function read(user: Person, conversationId: string) {
  const { body } = await user.agent.get(`/api/direct/${conversationId}/messages`).expect(200)
  return body.items
}

async function open(from: Person, to: Person) {
  const { body } = await from.agent.post('/api/direct').send({ userId: to.id }).expect(201)
  return body.id as string
}

beforeAll(async () => {
  anna = await person('anna')
  boris = await person('boris')
  vera = await person('vera')
  chat = await open(anna, boris)
})
afterAll(removePeople)

it('Reel ва Story ба чат мераванд, ҷавоб ва реаксия ба Story низ', async () => {
  const reel = await anna.agent
    .post('/api/reels')
    .send({ mediaId: await addMedia(anna.id, 'REEL'), caption: '' })
    .expect(201)
  const story = await anna.agent
    .post('/api/stories')
    .send({ mediaId: await addMedia(anna.id, 'STORY') })
    .expect(201)

  await send(anna, chat, { reelId: reel.body.id })
  await send(boris, chat, { storyId: story.body.id, text: '🔥' })
  const items = await read(anna, chat)
  expect(items[0]).toMatchObject({ storyId: story.body.id, text: '🔥', senderId: boris.id })
  expect(items[1]).toMatchObject({ reelId: reel.body.id, text: '' })
  await boris.agent.get('/api/stories/' + story.body.id).expect(200)
})

it('ҷавоб ба паём иқтибос дорад, паёми чати бегонаро иқтибос намекунем', async () => {
  const first = await send(anna, chat, { text: 'Салом' })
  const reply = await send(boris, chat, { text: 'Ваалейкум', replyToId: first.id })
  expect(reply.replyTo).toEqual({ id: first.id, senderId: anna.id, text: 'Салом', mediaKind: null })

  const other = await open(anna, vera)
  await vera.agent
    .post(`/api/direct/${other}/messages`)
    .send({ text: 'Ҳа', replyToId: first.id })
    .expect(404)
})

it('forward: файл дар ҳарду чат мемонад, бегона forward карда наметавонад', async () => {
  const mediaId = await addMedia(anna.id, 'MESSAGE')
  const message = await send(anna, chat, { mediaId })
  const other = await open(boris, vera)
  const path = `/api/messages/${message.id}/forward`
  await vera.agent.post(path).send({ conversationId: other }).expect(404)
  await boris.agent.post(path).send({ conversationId: other }).expect(204)
  expect((await read(vera, other))[0]).toMatchObject({ mediaId, forwarded: true })

  await anna.agent.delete(`/api/messages/${message.id}?for=all`).expect(204)
  expect(await prisma.media.count({ where: { id: mediaId } })).toBe(1)
  expect((await read(vera, other))[0].mediaId).toBe(mediaId)
})

it('паём: аз худам нест кардам — дигар мебинад, аз ҳама — ҳеҷ кас', async () => {
  const message = await send(anna, chat, { text: 'Нест мешавам' })
  const ids = async (user: Person) => (await read(user, chat)).map((el: { id: string }) => el.id)

  await boris.agent.delete(`/api/messages/${message.id}?for=me`).expect(204)
  expect(await ids(boris)).not.toContain(message.id)
  expect(await ids(anna)).toContain(message.id)

  await boris.agent.delete(`/api/messages/${message.id}?for=all`).expect(404)
  await anna.agent.delete(`/api/messages/${message.id}?for=all`).expect(204)
  expect(await ids(anna)).not.toContain(message.id)
})

it('чат: аз худам нест кардам, бо паёми нав бармегардад, баъд аз ҳама нест', async () => {
  const id = await open(vera, anna)
  await send(vera, id, { text: 'Кӯҳна' })
  await anna.agent.delete(`/api/direct/${id}?for=me`).expect(204)
  const list = async (user: Person) =>
    (await user.agent.get('/api/direct').expect(200)).body.items.map((el: { id: string }) => el.id)
  expect(await list(anna)).not.toContain(id)
  expect(await list(vera)).toContain(id)

  await send(vera, id, { text: 'Нав' })
  expect(await list(anna)).toContain(id)
  expect((await read(anna, id)).map((el: { text: string }) => el.text)).toEqual(['Нав'])

  await boris.agent.delete(`/api/direct/${id}?for=all`).expect(404)
  await anna.agent.delete(`/api/direct/${id}?for=all`).expect(204)
  await vera.agent.get(`/api/direct/${id}/messages`).expect(404)
})

it('капсулаи вақт: то рӯзаш матн ба гиранда намерасад', async () => {
  const openAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
  const message = await send(anna, chat, { text: 'Сюрприз', openAt })
  expect(message).toMatchObject({ text: 'Сюрприз', locked: false, openAt })
  expect((await read(boris, chat))[0]).toMatchObject({ text: '', locked: true, openAt })

  // Иқтибос ҳам сиррро намегӯяд, forward ҳам намешавад.
  const reply = await send(boris, chat, { text: 'Чӣ?', replyToId: message.id })
  expect(reply.replyTo.text).toBe('')
  await anna.agent
    .post(`/api/messages/${message.id}/forward`)
    .send({ conversationId: chat })
    .expect(403)

  await prisma.message.update({ where: { id: message.id }, data: { openAt: new Date(0) } })
  const items = await read(boris, chat)
  expect(items[1]).toMatchObject({ text: 'Сюрприз', locked: false })

  const past = new Date(Date.now() - 1000).toISOString()
  await anna.agent
    .post(`/api/direct/${chat}/messages`)
    .send({ text: 'Гузашта', openAt: past })
    .expect(400)
})

it('гурӯҳ: навиштан, ҳисоби нахондаҳо, танҳо админ илова ва хориҷ мекунад', async () => {
  const { body: group } = await anna.agent
    .post('/api/groups')
    .send({ title: 'Синф', userIds: [boris.id] })
    .expect(201)
  expect(group).toMatchObject({ title: 'Синф', isAdmin: true })
  expect(group.members).toHaveLength(2)
  await vera.agent.get(`/api/direct/${group.id}/messages`).expect(404)

  await send(anna, group.id, { text: 'Ба ҳама салом' })
  const unread = async () =>
    (await boris.agent.get(`/api/direct/${group.id}`).expect(200)).body.unreadCount
  expect(await unread()).toBe(1)
  await boris.agent.put(`/api/direct/${group.id}/read`).expect(204)
  expect(await unread()).toBe(0)

  const members = `/api/groups/${group.id}/members`
  await boris.agent
    .post(members)
    .send({ userIds: [vera.id] })
    .expect(404)
  await anna.agent
    .post(members)
    .send({ userIds: [vera.id] })
    .expect(204)
  await boris.agent.delete(`${members}/${vera.id}`).expect(404)
  await boris.agent.delete(`/api/direct/${group.id}?for=all`).expect(403)
  await boris.agent.patch(`/api/groups/${group.id}`).send({ title: 'Нав' }).expect(404)

  // Админ баромад — нафари аввал админ мешавад.
  await anna.agent.delete(`${members}/${anna.id}`).expect(204)
  await anna.agent.get(`/api/direct/${group.id}`).expect(404)
  const { body } = await boris.agent.get(`/api/direct/${group.id}`).expect(200)
  expect(body).toMatchObject({ isAdmin: true })
})
