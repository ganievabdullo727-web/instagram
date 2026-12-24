import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import {
  canSendMessage,
  canSeeContent,
  visibleAuthor,
} from '../src/modules/access/access.service.js'
import { createNotification, sendEvent } from '../src/modules/notifications/notifications.events.js'

vi.mock('../src/modules/notifications/notifications.events.js')
const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
async function person(name: string, closed = false) {
  const username = prefix + name
  const agent = request.agent(app)
  const { body } = await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Demo', password: randomUUID() })
    .expect(201)
  const id: string = body.id
  if (closed)
    await prisma.user.update({
      where: { id },
      data: { isPrivate: true, website: 'https://example.test/' },
    })
  return { agent, id, username, path: '/api/profiles/' + username, follow: '/api/follows/' + id }
}
const requests = '/api/follow-requests'
let viewer: Awaited<ReturnType<typeof person>>
beforeAll(async () => {
  viewer = await person('viewer')
})
afterAll(async () => {
  await prisma.user.deleteMany({ where: { username: { startsWith: prefix } } })
  await prisma.$disconnect()
})
it('[003-AC1][003-AC5] одна открытая подписка при повторах', async () => {
  const owner = await person('open')
  await viewer.agent.put(viewer.follow).expect(400)
  await viewer.agent.put('/api/follows/' + randomUUID()).expect(404)
  const first = viewer.agent.put(owner.follow).then((res) => res.status)
  const again = viewer.agent.put(owner.follow).then((res) => res.status)
  expect([await first, await again]).toEqual([204, 204])
  const profile = await viewer.agent.get(owner.path).expect(200)
  expect(profile.body).toMatchObject({ followerCount: 1, followState: 'ACCEPTED' })
  const mine = await viewer.agent.get(viewer.path).expect(200)
  expect(mine.body.followingCount).toBe(1)
  for (const path of [owner.path + '/followers', viewer.path + '/following']) {
    const list = await viewer.agent.get(path).expect(200)
    expect(list.body.items).toHaveLength(1)
  }
  expect(
    vi.mocked(sendEvent).mock.calls.filter(([event]) => event.recipientId === owner.id),
  ).toHaveLength(1)
})
async function pending(owner: typeof viewer) {
  await viewer.agent.put(owner.follow).expect(204)
  const { body } = await owner.agent.get(requests).expect(200)
  expect(body.items).toHaveLength(1)
  expect(body.items[0].user.id).toBe(viewer.id)
  return requests + '/' + body.items[0].id
}
it('[003-AC2][003-AC5] повторная заявка без доступа и дубликата', async () => {
  const owner = await person('pending', true)
  const path = await pending(owner)
  expect(await pending(owner)).toBe(path)
  const { body } = await viewer.agent.get(owner.path).expect(200)
  expect(body).toMatchObject({
    canSeeContent: false,
    followerCount: 0,
    followState: 'PENDING',
    website: null,
  })
  expect(createNotification).toHaveBeenCalledWith(expect.anything(), {
    recipientId: owner.id,
    actorId: viewer.id,
    kind: 'FOLLOW_REQUEST',
  })
})
it('[003-AC3][003-AC4][003-AC5][003-AC12] решение владельца, отказ и повтор подтверждения', async () => {
  const owner = await person('decision', true)
  const other = await person('outside')
  const path = await pending(owner)
  for (const who of [viewer, other]) {
    await who.agent.put(path).expect(404)
    await who.agent.delete(path).expect(404)
  }
  await owner.agent.delete(path).expect(204)
  await owner.agent.get(requests).expect(200, { items: [], nextCursor: null })
  expect((await viewer.agent.get(owner.path)).body.followerCount).toBe(0)
  const retry = await pending(owner)
  await owner.agent.put(retry).expect(204)
  await owner.agent.put(retry).expect(204)
  await owner.agent.delete(retry).expect(404)
  await owner.agent.get(requests).expect(200, { items: [], nextCursor: null })
  const profile = await viewer.agent.get(owner.path).expect(200)
  expect(profile.body).toMatchObject({
    followerCount: 1,
    canSeeContent: true,
    followState: 'ACCEPTED',
  })
  expect(
    vi
      .mocked(sendEvent)
      .mock.calls.filter(
        ([event]) => event.actorId === owner.id && event.kind === 'REQUEST_ACCEPTED',
      ),
  ).toHaveLength(1)
})
async function chat(owner: typeof viewer) {
  const [firstUserId, secondUserId] = [owner.id, viewer.id].sort()
  return prisma.conversation.create({ data: { firstUserId, secondUserId } })
}
it('[003-AC6][003-AC7] отписка сохраняет чат, повторная заявка не снимает запрет', async () => {
  const owner = await person('dialog', true)
  const path = await pending(owner)
  expect(await canSendMessage(viewer.id, owner.id)).toBe(false)
  await owner.agent.put(path).expect(204)
  expect(await canSendMessage(viewer.id, owner.id)).toBe(true)
  const dialog = await chat(owner)
  const before = await viewer.agent.get(viewer.path)
  await viewer.agent.delete(owner.follow).expect(204)
  expect((await viewer.agent.get(viewer.path)).body.followingCount).toBe(
    before.body.followingCount - 1,
  )
  await owner.agent.get(owner.path + '/followers').expect(200, { items: [], nextCursor: null })
  const following = await viewer.agent.get(viewer.path + '/following')
  expect(following.body.items).not.toContainEqual(expect.objectContaining({ id: owner.id }))
  const retry = await pending(owner)
  expect(await canSeeContent(viewer.id, owner.id)).toBe(false)
  expect(await canSendMessage(viewer.id, owner.id)).toBe(false)
  expect(await canSendMessage(owner.id, viewer.id)).toBe(false)
  expect(await prisma.conversation.count({ where: { id: dialog.id } })).toBe(1)
  await owner.agent.put(retry).expect(204)
  expect(await canSendMessage(owner.id, viewer.id)).toBe(true)
})
async function privacy(owner: typeof viewer, isPrivate: boolean) {
  const { body } = await owner.agent.get('/api/me/profile').expect(200)
  await owner.agent
    .patch('/api/me/profile')
    .send({ ...body, isPrivate })
    .expect(204)
}
it('[003-AC10][003-AC11] смена приватности сохраняет подписки, снимает заявки и запрет', async () => {
  const owner = await person('privacy')
  const other = await person('regular')
  await other.agent.put(owner.follow).expect(204)
  await privacy(owner, true)
  expect(await canSeeContent(other.id, owner.id)).toBe(true)
  expect(await canSeeContent(viewer.id, owner.id)).toBe(false)
  await owner.agent.put(await pending(owner)).expect(204)
  await chat(owner)
  await viewer.agent.delete(owner.follow).expect(204)
  await pending(owner)
  expect(await canSendMessage(owner.id, viewer.id)).toBe(false)
  await privacy(owner, false)
  expect(await canSendMessage(owner.id, viewer.id)).toBe(true)
  await owner.agent.get(requests).expect(200, { items: [], nextCursor: null })
  const { body } = await viewer.agent.get(owner.path).expect(200)
  expect(body).toMatchObject({ canSeeContent: true, followerCount: 1, followState: 'NONE' })
})
it('[003-AC8][003-AC9] видимость до одобрения и после отписки', async () => {
  const owner = await person('visibility', true)
  const path = await pending(owner)
  for (const step of ['pending', 'accepted', 'ended']) {
    if (step === 'accepted') await owner.agent.put(path).expect(204)
    if (step === 'ended') await viewer.agent.delete(owner.follow).expect(204)
    const allowed = step === 'accepted'
    const rows = await prisma.user.count({ where: { id: owner.id, ...visibleAuthor(viewer.id) } })
    expect(rows).toBe(allowed ? 1 : 0)
    const { body } = await viewer.agent.get(owner.path).expect(200)
    expect(body.website).toBe(allowed ? 'https://example.test/' : null)
    for (const key of ['posts', 'reels', 'followers', 'following'])
      await viewer.agent.get(owner.path + '/' + key).expect(allowed ? 200 : 403)
  }
})
it('[003-AC13] отмена заявки, повтор отмены и устаревшее решение', async () => {
  const owner = await person('cancel', true)
  const path = await pending(owner)
  for (let i = 0; i < 2; i++) await viewer.agent.delete(owner.follow).expect(204)
  await owner.agent.get(requests).expect(200, { items: [], nextCursor: null })
  await owner.agent.put(path).expect(404)
  expect((await viewer.agent.get(owner.path)).body.followerCount).toBe(0)
})
it('[003-AC14] только владелец удаляет подписчика, отправка в чате закрыта', async () => {
  const owner = await person('remove', true)
  const other = await person('unrelated')
  const path = await pending(owner)
  const remove = '/api/me/followers/' + viewer.id
  await owner.agent.delete(remove).expect(404)
  await owner.agent.put(path).expect(204)
  await chat(owner)
  await other.agent.delete(remove).expect(404)
  const before = await viewer.agent.get(viewer.path)
  await owner.agent.delete(remove).expect(204)
  expect((await viewer.agent.get(viewer.path)).body.followingCount).toBe(
    before.body.followingCount - 1,
  )
  const { body } = await viewer.agent.get(owner.path).expect(200)
  expect(body).toMatchObject({ canSeeContent: false, followerCount: 0, followState: 'NONE' })
  expect(await canSendMessage(viewer.id, owner.id)).toBe(false)
  expect(await canSendMessage(owner.id, viewer.id)).toBe(false)
})
it('[003-AC11] подписка во время открытия не остаётся в ожидании', async () => {
  const owner = await person('parallel', true)
  let result: Promise<number> | undefined
  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: owner.id }, data: { isPrivate: false } })
    await tx.follow.deleteMany({ where: { ownerId: owner.id, status: 'PENDING' } })
    result = viewer.agent.put(owner.follow).then((res) => res.status)
    await new Promise((resolve) => setTimeout(resolve, 250))
  })
  expect(await result).toBe(204)
  await owner.agent.get(requests).expect(200, { items: [], nextCursor: null })
  const { body } = await viewer.agent.get(owner.path).expect(200)
  expect(body.followState).toBe('ACCEPTED')
})
