import { randomUUID } from 'node:crypto'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import sharp from 'sharp'
import request from 'supertest'
import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
const avatarUpload = '/api/media?purpose=AVATAR'
let storage: string
let photo: Buffer

beforeAll(async () => {
  storage = await mkdtemp(join(tmpdir(), 'instagram-avatar-test-'))
  vi.stubEnv('AVATAR_STORAGE_DIR', join(storage, '.avatars'))
  photo = await sharp({
    create: { width: 4, height: 4, channels: 3, background: '#637dcc' },
  })
    .png()
    .toBuffer()
})

afterAll(async () => {
  try {
    await prisma.user.deleteMany({ where: { username: { startsWith: prefix } } })
  } finally {
    vi.unstubAllEnvs()
    if (storage) await rm(storage, { recursive: true, force: true })
    await prisma.$disconnect()
  }
})

async function createAccount(suffix: string) {
  const username = prefix + suffix
  const agent = request.agent(app)
  await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Тест', password: randomUUID() })
    .expect(201)
  return { agent, username }
}

it('[002-AC1][013-AC9][013-AC10] публикует только прикреплённый аватар владельца', async () => {
  const owner = await createAccount('owner')
  const viewer = await createAccount('viewer')
  const upload = await owner.agent.post(avatarUpload).type('image/png').send(photo).expect(201)
  expect(upload.body).toEqual({ kind: 'IMAGE', mediaId: expect.any(String) })
  const { mediaId } = upload.body as { mediaId: string }
  const media = '/api/media/' + mediaId
  const draft = await owner.agent
    .get(media)
    .expect('Content-Type', /image\/webp/)
    .expect(200)
  expect((await sharp(draft.body).metadata()).format).toBe('webp')
  await viewer.agent.get(media).expect(404)
  await request(app).get(media).expect(401)

  const stranger = await viewer.agent.get('/api/me/profile').expect(200)
  await viewer.agent
    .patch('/api/me/profile')
    .send({ ...stranger.body, avatarId: mediaId })
    .expect(403)
  const profile = await owner.agent.get('/api/me/profile').expect(200)
  await owner.agent
    .patch('/api/me/profile')
    .send({ ...profile.body, avatarId: mediaId, isPrivate: true })
    .expect(204)
  await owner.agent
    .get('/api/me/profile')
    .expect(200, { ...profile.body, avatarId: mediaId, isPrivate: true })
  const preview = await viewer.agent.get('/api/profiles/' + owner.username).expect(200)
  expect(preview.body).toMatchObject({ avatarId: mediaId, canSeeContent: false })
  await viewer.agent.get(media).expect('Cache-Control', 'private, no-store').expect(200)
  await owner.agent
    .patch('/api/me/profile')
    .send({ ...profile.body, avatarId: null, isPrivate: true })
    .expect(204)
  await viewer.agent.get(media).expect(404)
})

it('[013-AC1][013-AC6] сервер отклоняет невалидное содержимое и превышение лимита', async () => {
  const owner = await createAccount('validation')
  await owner.agent
    .post(avatarUpload)
    .type('image/png')
    .send(Buffer.from('not an image'))
    .expect(415)
  await owner.agent.post(avatarUpload).type('image/png').send(Buffer.alloc(10_000_001)).expect(413)
  const atLimit = Buffer.concat([photo, Buffer.alloc(10_000_000 - photo.length)])
  await owner.agent.post(avatarUpload).type('image/png').send(atLimit).expect(201)
})
