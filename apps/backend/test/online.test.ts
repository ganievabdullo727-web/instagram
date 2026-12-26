import { randomUUID } from 'node:crypto'
import { afterAll, beforeEach, expect, it } from 'vitest'
import { prisma } from '../src/lib/prisma.js'
import { isOnline, setOffline, setOnline } from '../src/modules/notifications/online.js'

const id = randomUUID()
const username = 'online' + id.slice(0, 8)

function saveTime(onlineAt: Date | null) {
  return prisma.user.update({ where: { id }, data: { onlineAt } })
}

beforeEach(async () => {
  await prisma.user.deleteMany({ where: { id } })
  await prisma.user.create({
    data: { id, username, email: username + '@example.test', passwordHash: 'x', fullName: 'Demo' },
  })
})

afterAll(async () => {
  await prisma.user.deleteMany({ where: { id } })
})

it('одам пайваст шуд — онлайн, баромад — не', async () => {
  expect(await isOnline(id)).toBe(false)
  await setOnline([id])
  expect(await isOnline(id)).toBe(true)
  await setOffline(id)
  expect(await isOnline(id)).toBe(false)
})

it('дар сервери дигар вкладка кушода аст — онлайн мемонад', async () => {
  await setOnline([id])
  // Сервери дигар баъди мо нишона гузошт.
  await saveTime(new Date(Date.now() + 1000))
  await setOffline(id)
  expect(await isOnline(id)).toBe(true)
})

it('сервер якбора хомӯш шуд — баъди як дақиқа одам онлайн нест', async () => {
  await saveTime(new Date(Date.now() - 61_000))
  expect(await isOnline(id)).toBe(false)
})
