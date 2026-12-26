import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { canSeeContent, changePrivacy } from '../src/modules/access/access.service.js'
import { checkMedia } from '../src/modules/media/media.service.js'

vi.mock('../src/modules/access/access.service.js')
vi.mock('../src/modules/media/media.service.js')

const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
async function person(name: string) {
  const agent = request.agent(app)
  const username = prefix + name
  const { body } = await agent
    .post('/api/auth/register')
    .send({ username, fullName: 'Demo', email: username + '@example.test', password: randomUUID() })
    .expect(201)
  return { agent, username, id: body.id as string }
}
afterAll(async () => {
  await prisma.user.deleteMany({ where: { username: { startsWith: prefix } } })
  await prisma.$disconnect()
})

const me = '/api/me/profile'
const fields = {
  fullName: 'Новое имя',
  bio: 'Текст',
  website: 'https://example.test/',
  gender: 'OTHER',
  avatarId: null,
  isPrivate: false,
}
it('[002-AC1][002-AC2] сохраняет свои поля, отклоняет подмену владельца', async () => {
  const owner = await person('edit')
  const other = await person('other')
  const data = { ...fields, username: prefix + 'renamed' }
  await owner.agent.patch(me).send(data).expect(204)
  await owner.agent.get(me).expect(200, data)
  await other.agent
    .patch(me)
    .send({ ...data, username: other.username, userId: owner.id })
    .expect(400)
  await owner.agent.get(me).expect(200, data)
  const avatar = await media(owner.id, 'AVATAR')
  vi.mocked(checkMedia).mockResolvedValueOnce('FORBIDDEN')
  await other.agent
    .patch(me)
    .send({ ...data, username: other.username, avatarId: avatar.id })
    .expect(403)
  vi.mocked(checkMedia).mockResolvedValueOnce(undefined)
  vi.mocked(changePrivacy).mockImplementationOnce(async (tx, id, isPrivate) => {
    await tx.user.update({ where: { id }, data: { isPrivate } })
  })
  const settings = { ...data, avatarId: avatar.id, isPrivate: true }
  await owner.agent.patch(me).send(settings).expect(204)
  expect(checkMedia).toHaveBeenCalledWith(owner.id, [avatar.id], 'AVATAR')
  expect(changePrivacy).toHaveBeenCalledWith(expect.anything(), owner.id, true)
  await owner.agent.get(me).expect(200, settings)
})
function media(ownerId: string, purpose: 'AVATAR' | 'POST' | 'REEL') {
  const video = purpose === 'REEL'
  return prisma.media.create({
    data: {
      ownerId,
      purpose,
      kind: video ? 'VIDEO' : 'IMAGE',
      mimeType: video ? 'video/mp4' : 'image/jpeg',
      size: 100,
      fileName: randomUUID(),
    },
  })
}
it('[002-AC3] сохраняет старое имя при конфликте или неверном формате', async () => {
  const a = await person('first')
  const b = await person('second')
  for (const username of [b.username, b.username.toUpperCase()]) {
    await a.agent
      .patch(me)
      .send({ ...fields, username })
      .expect(409, { code: 'USERNAME_TAKEN' })
  }
  for (const username of ['..', 'a b', 'тест', 'a'.repeat(31)]) {
    await a.agent
      .patch(me)
      .send({ ...fields, username })
      .expect(400)
  }
  const { body } = await a.agent.get(me).expect(200)
  expect(body.username).toBe(a.username)
  expect(body.bio).toBe('')
})
it('[002-AC4][002-AC5] закрытая карточка до и после заявки', async () => {
  const a = await person('private')
  const b = await person('guest')
  await prisma.user.update({
    where: { id: a.id },
    data: { isPrivate: true, website: fields.website, bio: 'bio' },
  })
  vi.mocked(canSeeContent).mockResolvedValue(false)
  const path = '/api/profiles/' + a.username
  for (const followState of ['NONE', 'PENDING']) {
    if (followState === 'PENDING')
      await prisma.follow.create({ data: { ownerId: a.id, followerId: b.id, status: 'PENDING' } })
    await b.agent.get(path).expect(200, {
      id: a.id,
      username: a.username,
      fullName: 'Demo',
      avatarId: null,
      bio: 'bio',
      website: null,
      postCount: 0,
      followerCount: 0,
      followingCount: 0,
      isOwner: false,
      blocked: false,
      closeFriend: false,
      isPrivate: true,
      followState,
      followsMe: false,
      canSeeContent: false,
    })
    for (const list of ['followers', 'following'])
      await b.agent.get(path + '/' + list).expect(403, { code: 'FORBIDDEN' })
  }
})
it('[002-AC6][002-AC7] владелец, подписчик и открытый профиль, 21 связь одной даты', async () => {
  const a = await person('list')
  const b = await person('reader')
  const date = new Date()
  await prisma.user.update({
    where: { id: a.id },
    data: { isPrivate: true, website: fields.website },
  })
  const ids = [b.id]
  for (let i = 0; i < 20; i++) {
    const username = prefix + 'row' + i
    const user = await prisma.user.create({
      data: {
        username,
        fullName: 'Demo',
        email: username + '@example.test',
        passwordHash: randomUUID(),
      },
    })
    ids.push(user.id)
  }
  for (const followerId of ids)
    await prisma.follow.create({
      data: { followerId, ownerId: a.id, status: 'ACCEPTED', createdAt: date },
    })
  await prisma.follow.create({ data: { followerId: a.id, ownerId: b.id, status: 'ACCEPTED' } })
  await prisma.post.create({ data: { authorId: a.id, archivedAt: date } })
  const path = '/api/profiles/' + a.username
  vi.mocked(canSeeContent).mockResolvedValue(true)
  for (const who of [a, b]) {
    const { body } = await who.agent.get(path).expect(200)
    expect(body).toMatchObject({
      website: fields.website,
      followerCount: 21,
      followingCount: 1,
      postCount: 0,
      isOwner: who === a,
      canSeeContent: true,
    })
    if (who === b) expect(canSeeContent).toHaveBeenCalledWith(b.id, a.id)
    const first = await who.agent.get(path + '/followers').expect(200)
    expect(first.body.items).toHaveLength(20)
    const last = await who.agent
      .get(path + '/followers')
      .query({ cursor: first.body.nextCursor })
      .expect(200)
    expect(last.body.items).toHaveLength(1)
    expect(last.body.nextCursor).toBeNull()
    const rows = [...first.body.items, ...last.body.items]
    expect(rows.map((el) => el.id).sort()).toEqual([...ids].sort())
    await who.agent.get(path + '/following').expect(200, {
      items: [{ id: b.id, username: b.username, fullName: 'Demo', avatarId: null }],
      nextCursor: null,
    })
  }
  await prisma.follow.deleteMany({ where: { ownerId: a.id, followerId: b.id } })
  await prisma.user.update({ where: { id: a.id }, data: { isPrivate: false } })
  vi.mocked(canSeeContent).mockResolvedValue(false)
  const open = await b.agent.get(path).expect(200)
  expect(open.body).toMatchObject({
    canSeeContent: true,
    followState: 'NONE',
    website: fields.website,
    followerCount: 20,
  })
  await b.agent.get(path + '/followers').expect(200)
})
it('[002-AC8] вкладки разделены, архив скрыт и закрытые материалы недоступны', async () => {
  const a = await person('grid')
  const b = await person('viewer')
  const path = '/api/profiles/' + a.username
  const image = await media(a.id, 'POST')
  const video = await media(a.id, 'REEL')
  const post = await prisma.post.create({
    data: { authorId: a.id, media: { create: { mediaId: image.id, position: 0 } } },
  })
  const reel = await prisma.reel.create({ data: { authorId: a.id, mediaId: video.id } })
  const count = await b.agent.get(path).expect(200)
  expect(count.body.postCount).toBe(1)
  await b.agent.get(path + '/posts').expect(200, {
    items: [
      {
        id: post.id,
        type: 'POST',
        mediaId: image.id,
        mediaKind: 'IMAGE',
        mediaCount: 1,
        createdAt: post.createdAt.toISOString(),
      },
    ],
    nextCursor: null,
  })
  await b.agent.get(path + '/reels').expect(200, {
    items: [
      {
        id: reel.id,
        type: 'REEL',
        mediaId: video.id,
        mediaKind: 'VIDEO',
        mediaCount: 1,
        createdAt: reel.createdAt.toISOString(),
      },
    ],
    nextCursor: null,
  })
  await prisma.post.update({ where: { id: post.id }, data: { archivedAt: new Date() } })
  await b.agent.get(path + '/posts').expect(200, { items: [], nextCursor: null })
  await prisma.user.update({ where: { id: a.id }, data: { isPrivate: true } })
  vi.mocked(canSeeContent).mockResolvedValue(false)
  for (const type of ['posts', 'reels'])
    await b.agent.get(path + '/' + type).expect(403, { code: 'FORBIDDEN' })
})
it('[002-AC4] изменение доступа не раскрывает сайт без подтверждённой связи', async () => {
  const a = await person('transition')
  const b = await person('reader2')
  await prisma.user.update({
    where: { id: a.id },
    data: { website: fields.website, isPrivate: true },
  })
  vi.mocked(canSeeContent).mockResolvedValue(true)
  const res = await b.agent.get('/api/profiles/' + a.username).expect(200)
  expect(res.body.website).toBeNull()
})
