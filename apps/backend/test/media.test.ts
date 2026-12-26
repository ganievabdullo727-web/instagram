import { randomUUID } from 'node:crypto'
import { readdir, rm } from 'node:fs/promises'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { maxPhotoSize, maxVideoSize, maxVoiceSize } from '../src/modules/media/media.files.js'
import { checkMedia, deleteMediaFile } from '../src/modules/media/media.service.js'
import { createVideo, createVoice, hideDuration, resizeVideo } from './sample-video.js'

// Своя папка на диске, до загрузки сервера. Файлы других тестов, например 010, в неё не попадают,
// поэтому сравнение всей папки точно находит лишний файл 013.
const storage = await vi.hoisted(async () => {
  const { mkdir, mkdtemp } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const folder = await mkdtemp(join(tmpdir(), 'instagram-013-'))
  process.env.MEDIA_STORAGE_DIR = join(folder, 'uploads')
  process.env.AVATAR_STORAGE_DIR = join(folder, 'avatars')
  await mkdir(process.env.MEDIA_STORAGE_DIR)
  await mkdir(process.env.AVATAR_STORAGE_DIR)
  return folder
})

// Все файлы 013: общая папка и отдельная папка аватаров 002.
function storedFiles() {
  return readdir(storage, { recursive: true })
}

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
  await prisma.conversation.deleteMany({ where: { firstUser: mine } })
  await prisma.post.deleteMany({ where: { author: mine } })
  await prisma.story.deleteMany({ where: { author: mine } })
  await prisma.reel.deleteMany({ where: { author: mine } })
  await prisma.user.deleteMany({ where: mine })
  await rm(storage, { recursive: true })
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
      // Аватар 002 сжимает, остальные фото хранятся байт в байт.
      const stored =
        purpose === 'AVATAR'
          ? { mimeType: 'image/webp' }
          : { size: maxPhotoSize, mimeType: 'image/png' }
      expect(saved).toMatchObject({ ownerId: owner.id, purpose, ...stored })

      const before = await storedFiles()
      const refused = await upload(owner, purpose, photo(maxPhotoSize + 1)).expect(413)
      expect(refused.body.code).toBe('FILE_TOO_LARGE')
      expect(await storedFiles()).toEqual(before)
    },
  )

  it('[013-AC6] подменённый тип и фото вместо Reel отклоняются без файла на диске', async () => {
    const before = await storedFiles()
    const fake = await upload(owner, 'POST', Buffer.from('<script>alert(1)</script>')).expect(415)
    expect(fake.body.code).toBe('FILE_TYPE')
    await upload(owner, 'POST', Buffer.alloc(0)).expect(415)
    await upload(owner, 'REEL', png).expect(415)
    await upload(owner, 'OTHER', png).expect(400)
    await request(app).post('/api/media?purpose=POST').send(png).expect(401)
    expect(await storedFiles()).toEqual(before)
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

  it.each(['POST', 'STORY', 'REEL'])(
    '[013-AC2] видео для %s проходит на 50 000 000 байт, плюс один байт отклоняется',
    async (purpose) => {
      const video = await createVideo(2)
      const { body } = await upload(owner, purpose, resizeVideo(video, maxVideoSize)).expect(201)
      expect(body).toEqual({ mediaId: expect.any(String), kind: 'VIDEO' })
      const saved = await prisma.media.findUniqueOrThrow({ where: { id: body.mediaId } })
      expect(saved).toMatchObject({ mimeType: 'video/mp4', size: maxVideoSize, duration: 2000 })

      const before = await storedFiles()
      const large = resizeVideo(video, maxVideoSize + 1)
      const refused = await upload(owner, purpose, large).expect(413)
      expect(refused.body.code).toBe('FILE_TOO_LARGE')
      expect(await storedFiles()).toEqual(before)
    },
    20_000,
  )

  it.each([
    { purpose: 'STORY', seconds: 60 },
    { purpose: 'REEL', seconds: 90 },
    { purpose: 'POST', seconds: 180 },
  ])(
    '[013-AC3] видео для $purpose проходит на $seconds секундах, плюс одна отклоняется',
    async ({ purpose, seconds }) => {
      const { body } = await upload(owner, purpose, await createVideo(seconds)).expect(201)
      expect(body.kind).toBe('VIDEO')

      const before = await storedFiles()
      const long = await createVideo(seconds + 1)
      const refused = await upload(owner, purpose, long).expect(422)
      expect(refused.body.code).toBe('FILE_TOO_LONG')
      await upload(owner, purpose, hideDuration(long)).expect(422)
      await upload(owner, purpose, await createVideo(seconds + 1, 'webm')).expect(422)
      expect(await storedFiles()).toEqual(before)
    },
  )

  it('[013-AC6] формат видео определяется по содержимому', async () => {
    const types = [
      { type: 'mp4', mimeType: 'video/mp4' },
      { type: 'mov', mimeType: 'video/quicktime' },
      { type: 'webm', mimeType: 'video/webm' },
    ] as const
    for (const el of types) {
      const { body } = await upload(owner, 'POST', await createVideo(1, el.type)).expect(201)
      const saved = await prisma.media.findUniqueOrThrow({ where: { id: body.mediaId } })
      expect(saved).toMatchObject({ kind: 'VIDEO', mimeType: el.mimeType })
    }

    const before = await storedFiles()
    const video = await createVideo(1)
    const broken = Buffer.concat([video.subarray(0, 40), Buffer.alloc(5000, 7)])
    await upload(owner, 'POST', broken).expect(415)
    await upload(owner, 'AVATAR', video).expect(415)
    await upload(owner, 'MESSAGE', video).expect(415)
    expect(await storedFiles()).toEqual(before)
  })

  it('[013-AC5][013-AC7] смешанная карусель с двумя видео больше 50 МБ в сумме проходит', async () => {
    const video = resizeVideo(await createVideo(1), 30_000_000)
    const first = await upload(owner, 'POST', video).expect(201)
    const second = await upload(owner, 'POST', video).expect(201)
    const image = await uploadId(owner, 'POST')
    const mediaIds = [first.body.mediaId, image, second.body.mediaId]
    expect(await checkMedia(owner.id, mediaIds, 'POST')).toBeUndefined()
    expect(await checkMedia(viewer.id, mediaIds, 'POST')).toBe('NOT_FOUND')
    expect(await checkMedia(owner.id, [first.body.mediaId], 'REEL')).toBe('NOT_FOUND')
  }, 20_000)

  it('[013-AC8][013-AC9] Reel читается частями и закрывается после отписки', async () => {
    const closed = await person('reel', true)
    const video = await createVideo(2)
    const { body } = await upload(closed, 'REEL', video).expect(201)
    const path = '/api/media/' + body.mediaId
    await prisma.reel.create({ data: { authorId: closed.id, mediaId: body.mediaId } })
    await viewer.agent.get(path).expect(404)

    const follow = { ownerId: closed.id, followerId: viewer.id }
    await prisma.follow.create({ data: { ...follow, status: 'ACCEPTED' } })
    const part = await viewer.agent.get(path).set('Range', 'bytes=0-99').expect(206)
    expect(part.headers).toMatchObject({
      'content-type': 'video/mp4',
      'content-range': 'bytes 0-99/' + video.length,
    })
    expect(part.body).toEqual(video.subarray(0, 100))
    await prisma.follow.deleteMany({ where: follow })
    await viewer.agent.get(path).set('Range', 'bytes=0-99').expect(404)
  })

  // Голос, 013-AC4, — отдельная поставка для Direct.
  it('[011-AC15] отмена сообщения удаляет файл с диска', async () => {
    const { body } = await owner.agent.post('/api/direct').send({ userId: viewer.id }).expect(201)
    const before = await storedFiles()
    const mediaId = await uploadId(owner, 'MESSAGE')
    const sent = await owner.agent
      .post('/api/direct/' + body.id + '/messages')
      .send({ mediaId })
      .expect(201)
    await viewer.agent.get('/api/media/' + mediaId).expect(200)
    await owner.agent.delete('/api/messages/' + sent.body.id).expect(204)
    await viewer.agent.get('/api/media/' + mediaId).expect(404)
    expect(await storedFiles()).toEqual(before)
  })

  it('[013-AC8] файл, пропавший с диска, отвечает «не найдено», а не сбоем сервера', async () => {
    const mediaId = await uploadId(owner, 'POST')
    const { fileName } = await prisma.media.findUniqueOrThrow({ where: { id: mediaId } })
    await owner.agent.get('/api/media/' + mediaId).expect(200)
    await deleteMediaFile(fileName)
    const { body } = await owner.agent.get('/api/media/' + mediaId).expect(404)
    expect(body.code).toBe('NOT_FOUND')
  })

  it('[013-AC4] голос проходит на 5 000 000 байт и 60 секундах, превышение отклоняется', async () => {
    const voice = await createVoice(60)
    const { body } = await upload(owner, 'MESSAGE', resizeVideo(voice, maxVoiceSize)).expect(201)
    expect(body).toEqual({ mediaId: expect.any(String), kind: 'AUDIO' })
    const saved = await prisma.media.findUniqueOrThrow({ where: { id: body.mediaId } })
    expect(saved).toMatchObject({ mimeType: 'audio/mp4', size: maxVoiceSize, duration: 60_000 })
    const recorded = await upload(owner, 'MESSAGE', await createVoice(2, 'webm')).expect(201)
    const file = await owner.agent.get('/api/media/' + recorded.body.mediaId).expect(200)
    expect(file.headers['content-type']).toContain('audio/webm')

    const before = await storedFiles()
    const large = resizeVideo(voice, maxVoiceSize + 1)
    const refused = await upload(owner, 'MESSAGE', large).expect(413)
    expect(refused.body.code).toBe('FILE_TOO_LARGE')
    const long = await createVoice(61)
    for (const el of [long, hideDuration(long), await createVoice(61, 'webm')]) {
      const answer = await upload(owner, 'MESSAGE', el).expect(422)
      expect(answer.body.code).toBe('FILE_TOO_LONG')
    }
    for (const el of ['POST', 'STORY', 'REEL', 'AVATAR']) await upload(owner, el, voice).expect(415)
    expect(await storedFiles()).toEqual(before)
  })
})
