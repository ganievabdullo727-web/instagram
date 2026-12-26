import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

// Ҳар файли тест номҳои худро дорад, барои ҳамин тестҳо ба ҳамдигар халал намерасонанд.
export const prefix = randomUUID().replaceAll('-', '').slice(0, 12)
export const password = randomUUID()

// Одами нав бо сеанси худаш.
export async function person(name: string) {
  const username = prefix + name
  const agent = request.agent(app)
  const { body, headers } = await agent
    .post('/api/auth/register')
    .send({ username, email: username + '@example.test', fullName: 'Demo', password })
    .expect(201)
  const cookie: string = headers['set-cookie'][0].split(';')[0]
  return { agent, id: body.id as string, username, cookie }
}
export type Person = Awaited<ReturnType<typeof person>>

// Файл дар база, бе худи файл дар диск.
export async function addMedia(ownerId: string, purpose: 'POST' | 'STORY' | 'REEL' | 'MESSAGE') {
  const isVideo = purpose === 'REEL'
  const { id } = await prisma.media.create({
    data: {
      ownerId,
      purpose,
      fileName: randomUUID(),
      duration: isVideo ? 2000 : undefined,
      size: 100,
      kind: isVideo ? 'VIDEO' : 'IMAGE',
      mimeType: isVideo ? 'video/mp4' : 'image/png',
    },
  })
  return id
}

export async function removePeople() {
  const users = { username: { startsWith: prefix } }
  await prisma.post.deleteMany({ where: { author: users } })
  await prisma.reel.deleteMany({ where: { author: users } })
  await prisma.story.deleteMany({ where: { author: users } })
  await prisma.conversation.deleteMany({
    where: { OR: [{ firstUser: users }, { members: { some: { user: users } } }] },
  })
  await prisma.media.deleteMany({ where: { owner: users } })
  await prisma.user.deleteMany({ where: users })
  await prisma.$disconnect()
}
