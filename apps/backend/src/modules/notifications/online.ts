import type { Server } from 'socket.io'
import { prisma } from '../../lib/prisma.js'

// Кӣ онлайн аст. Дар Vercel серверҳо бисёранд, барои ҳамин ҷавоб дар база меистад.
const beatTime = 25_000
const onlineTime = 60_000

let io: Server | undefined
// Ин сервер кай охирин бор барои ҳар одам нишона гузошт.
const beats = new Map<string, Date>()

function hasTab(userId: string) {
  return io?.sockets.adapter.rooms.has(`user:${userId}`) ?? false
}

export async function setOnline(userIds: string[]) {
  const onlineAt = new Date()
  for (const el of userIds) beats.set(el, onlineAt)
  await prisma.user.updateMany({ where: { id: { in: userIds } }, data: { onlineAt } })
}

// Вкладкаи охирин пӯшида шуд. Сервери дигар баъди мо нишона монда бошад, онро нест намекунем.
export async function setOffline(userId: string) {
  const last = beats.get(userId)
  if (hasTab(userId) || !last) return
  beats.delete(userId)
  await prisma.user.updateMany({
    where: { id: userId, onlineAt: { lte: last } },
    data: { onlineAt: null },
  })
}

export function onlineSince() {
  return new Date(Date.now() - onlineTime)
}

export async function isOnline(userId: string) {
  if (hasTab(userId)) return true
  const count = await prisma.user.count({ where: { id: userId, onlineAt: { gt: onlineSince() } } })
  return count > 0
}

export function startOnline(server: Server) {
  io = server
  const beat = setInterval(() => {
    const userIds = [...beats.keys()].filter((el) => hasTab(el))
    if (userIds.length > 0) setOnline(userIds).catch((error) => console.error(error))
  }, beatTime)
  beat.unref()
}
