import { randomUUID } from 'node:crypto'
import { readdir, unlink } from 'node:fs/promises'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { checkMedia, maxPhotoSize, mediaFolder } from '../src/modules/media/media.service.js'

const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

// Настоящее фото, дополненное нулями до нужного размера.
function photo(size: number) {
  return Buffer.concat([png, Buffer.alloc(size - png.length)])
}

async function person(name: string, isPrivate = false) {
  const username = prefix + name
  const agent = request.agent(app)
  const { body } = await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Demo', password: randomUUID() })
    .expect(201)
  const id: string = body.id
  if (isPrivate) await prisma.user.update({ where: { id }, data: { isPrivate } })
  return { agent, id }
}

function upload(user: Awaited<ReturnType<typeof person>>, purpose: string, file: Buffer) {
  return user.agent
    .post('/api/media?purpose=' + purpose)
    .set('Content-Type', 'image/png')
    .send(file)
}

async function uploadId(user: Awaited<ReturnType<typeof person>>, purpose: string) {
  const { body } = await upload(user, purpose, png).expect(201)
  return body.mediaId as string
}

function createPost(authorId: string, mediaId: string) {
  return prisma.post.create({ data: { authorId, media: { create: { mediaId, position: 0 } } } })
}

let owner: Awaited<ReturnType<typeof person>>
let viewer: Awaited<ReturnType<typeof person>>

beforeAll(async () => {
  owner = await person('owner')
  viewer = await person('viewer')
})

afterAll(async () => {
  const mine = { username: { startsWith: prefix } }
  const files = await prisma.media.findMany({
    where: { owner: mine },
    select: { fileName: true },
  })
  await prisma.conversation.deleteMany({ where: { firstUser: mine } })
  await prisma.post.deleteMany({ where: { author: mine } })
  await prisma.story.deleteMany({ where: { author: mine } })
  await prisma.reel.deleteMany({ where: { author: mine } })
  await prisma.user.deleteMany({ where: mine })
  for (const el of files) await unlink(mediaFolder + el.fileName)
  await prisma.$disconnect()
})

// 013 · Dev 3 · Daler. Строки взяты из changes/013-media/plan.md.
// Берите одну: замените it.todo на it, увидьте падение, потом пишите логику.
describe('013 media', () => {
  it.each(['AVATAR', 'POST', 'STORY', 'MESSAGE'])(
    '[013-AC1] фото для %s проходит на 10 000 000 байт, плюс один байт отклоняется',
    async (purpose) => {
      const { body } = await upload(owner, purpose, photo(maxPhotoSize)).expect(201)
      expect(body).toEqual({ mediaId: expect.any(String), kind: 'IMAGE' })
      const saved = await prisma.media.findUniqueOrThrow({ where: { id: body.mediaId } })
      expect(saved).toMatchObject({ ownerId: owner.id, purpose, size: maxPhotoSize })

      const before = await readdir(mediaFolder)
      const refused = await upload(owner, purpose, photo(maxPhotoSize + 1)).expect(413)
      expect(refused.body.code).toBe('FILE_TOO_LARGE')
      expect(await readdir(mediaFolder)).toEqual(before)
    },
  )

  it('[013-AC6] подменённый тип и фото вместо Reel отклоняются без файла на диске', async () => {
    const before = await readdir(mediaFolder)
    const fake = await upload(owner, 'POST', Buffer.from('<script>alert(1)</script>')).expect(415)
    expect(fake.body.code).toBe('FILE_TYPE')
    await upload(owner, 'POST', Buffer.alloc(0)).expect(415)
    await upload(owner, 'REEL', png).expect(415)
    await upload(owner, 'OTHER', png).expect(400)
    await request(app).post('/api/media?purpose=POST').send(png).expect(401)
    expect(await readdir(mediaFolder)).toEqual(before)
  })

  it('[013-AC7] ошибка одного файла в середине отклоняет весь набор', async () => {
    const first = await uploadId(owner, 'POST')
    const last = await uploadId(owner, 'POST')
    const story = await uploadId(owner, 'STORY')
    expect(await checkMedia(owner.id, [first, last], 'POST')).toBeUndefined()
    expect(await checkMedia(owner.id, [first, randomUUID(), last], 'POST')).toBe('NOT_FOUND')
    expect(await checkMedia(owner.id, [first, story, last], 'POST')).toBe('NOT_FOUND')
    expect(await checkMedia(owner.id, [first, first], 'POST')).toBe('NOT_FOUND')
    await createPost(owner.id, last)
    expect(await checkMedia(owner.id, [first, last], 'POST')).toBe('NOT_FOUND')
  })

  it('[013-AC10] чужой файл не проходит проверку, его владелец не меняется', async () => {
    const mediaId = await uploadId(owner, 'POST')
    expect(await checkMedia(viewer.id, [mediaId], 'POST')).toBe('NOT_FOUND')
    const media = await prisma.media.findUniqueOrThrow({
      where: { id: mediaId },
      include: { postMedia: true },
    })
    expect(media).toMatchObject({ ownerId: owner.id, postMedia: null })
  })

  it('[013-AC8][013-AC9] до привязки фото открывает только загрузивший', async () => {
    const mediaId = await uploadId(owner, 'POST')
    const path = '/api/media/' + mediaId
    const { body, headers } = await owner.agent.get(path).expect(200)
    expect(body).toEqual(png)
    expect(headers).toMatchObject({
      'content-type': 'image/png',
      'cache-control': 'private, no-store',
    })
    const part = await owner.agent.get(path).set('Range', 'bytes=0-3').expect(206)
    expect(part.body).toEqual(png.subarray(0, 4))
    await viewer.agent.get(path).expect(404)
    await viewer.agent.get('/api/media/' + randomUUID()).expect(404)
    await request(app).get(path).expect(401)
  })

  it('[013-AC8][013-AC9] после отписки и архива старый адрес поста закрыт', async () => {
    const closed = await person('closed', true)
    const mediaId = await uploadId(closed, 'POST')
    const post = await createPost(closed.id, mediaId)
    const path = '/api/media/' + mediaId
    await viewer.agent.get(path).expect(404)

    const follow = { ownerId: closed.id, followerId: viewer.id }
    await prisma.follow.create({ data: { ...follow, status: 'ACCEPTED' } })
    await viewer.agent.get(path).expect(200)
    await prisma.follow.deleteMany({ where: follow })
    await viewer.agent.get(path).expect(404)

    await prisma.user.update({ where: { id: closed.id }, data: { isPrivate: false } })
    await viewer.agent.get(path).expect(200)
    await prisma.post.update({ where: { id: post.id }, data: { archivedAt: new Date() } })
    await viewer.agent.get(path).expect(404)
    await closed.agent.get(path).expect(200)
    await prisma.post.delete({ where: { id: post.id } })
    await viewer.agent.get(path).expect(404)
  })

  it('[013-AC9] Story закрывается для зрителя через 24 часа, для автора остаётся', async () => {
    const mediaId = await uploadId(owner, 'STORY')
    const story = await prisma.story.create({ data: { authorId: owner.id, mediaId } })
    await viewer.agent.get('/api/media/' + mediaId).expect(200)
    const createdAt = new Date(Date.now() - 24 * 60 * 60 * 1000)
    await prisma.story.update({ where: { id: story.id }, data: { createdAt } })
    await viewer.agent.get('/api/media/' + mediaId).expect(404)
    await owner.agent.get('/api/media/' + mediaId).expect(200)
  })

  it('[013-AC8][013-AC9] аватар видят все, файл сообщения — только участники', async () => {
    const closed = await person('avatar', true)
    const avatarId = await uploadId(closed, 'AVATAR')
    await prisma.user.update({ where: { id: closed.id }, data: { avatarId } })
    await viewer.agent.get('/api/media/' + avatarId).expect(200)

    const [firstUserId, secondUserId] = [owner.id, closed.id].sort()
    const chat = await prisma.conversation.create({ data: { firstUserId, secondUserId } })
    const mediaId = await uploadId(owner, 'MESSAGE')
    await prisma.message.create({
      data: { conversationId: chat.id, senderId: owner.id, mediaId },
    })
    await owner.agent.get('/api/media/' + mediaId).expect(200)
    await closed.agent.get('/api/media/' + mediaId).expect(200)
    await viewer.agent.get('/api/media/' + mediaId).expect(404)
  })

  // Видео и голос ждут решения о способе измерить длительность.
  it.todo(
    '[013-AC2] видео истории, Reel и поста проходит на 50 000 000 байт, плюс один байт отклоняется',
  )
  it.todo(
    '[013-AC3][013-AC4] для Story, Reel и поста включая карусель принять 60, 90 и 180 секунд соответственно, превышение отклонить, для голоса принять 60 секунд и 5 000 000 байт, отклонить отдельное превышение времени или размера',
  )
  it.todo(
    '[013-AC6] прямой запрос с подменённым типом, недопустимым размером или длительностью отклоняется при обходе формы',
  )
  it.todo(
    '[013-AC5][013-AC7] два допустимых видео с суммой больше 50 МБ проходят, ошибка одного файла исключает частичный пост и сообщение с ошибочным вложением',
  )
})
