import { randomUUID } from 'node:crypto'
import type { Server as HttpServer } from 'node:http'
import { setTimeout as wait } from 'node:timers/promises'
import type { LiveEvent, NotificationKind } from '@instagram/shared'
import { createAdapter } from '@socket.io/postgres-adapter'
import { attachDatabasePool, waitUntil } from '@vercel/functions'
import pg from 'pg'
import { Server } from 'socket.io'
import type { Prisma } from '../../generated/prisma/client.js'
import { getSessionToken } from '../../lib/require-user.js'
import { findUserId } from '../account/account.service.js'
import { pushEvent } from '../push/push.service.js'
import { isOnline, startOnline } from './online.js'

export type NewNotification = {
  recipientId: string
  actorId: string
  kind: NotificationKind
  postId?: string
  commentId?: string
  storyId?: string
  reelId?: string
}

// Хабарро ба база менависем, дар ҳамон транзаксияи лайк ё комментарий.
// Ба худам хабар намеравад, такрори ҳамон лайк хабари дуюм намесозад.
export async function createNotification(tx: Prisma.TransactionClient, input: NewNotification) {
  if (input.recipientId === input.actorId) return
  if (input.postId || input.storyId || input.reelId) {
    const { postId = null, commentId = null, storyId = null, reelId = null } = input
    const same = await tx.notification.findFirst({
      where: { ...input, postId, commentId, storyId, reelId },
      select: { id: true },
    })
    if (same) return
  }
  await tx.notification.create({ data: input })
  // Заявка қабул шуд: ба ӯ «қабул шуд», ба ман «обуначии нав».
  if (input.kind === 'REQUEST_ACCEPTED') {
    const { recipientId, actorId } = input
    await tx.notification.create({
      data: { recipientId: actorId, actorId: recipientId, kind: 'FOLLOW' },
    })
  }
}

// Сигнал ба ҳамаи вкладкаҳои одам. Баъди тамом шудани транзаксия даъват кунед.
// Одам онлайн набошад, ба телефонаш push меравад.
export function sendEvent(event: LiveEvent) {
  sendToUser(event.recipientId, 'event', event)
  waitUntil(sendPushIfAway(event).catch((error) => console.error(error)))
  if (event.kind === 'REQUEST_ACCEPTED') {
    const { recipientId, actorId } = event
    const follow: LiveEvent = {
      id: randomUUID(),
      kind: 'FOLLOW',
      actorId: recipientId,
      recipientId: actorId,
      targetId: recipientId,
    }
    sendToUser(actorId, 'event', follow)
  }
}

async function sendPushIfAway(event: LiveEvent) {
  if (await isOnline(event.recipientId)) return
  await pushEvent(event)
}

let io: Server | undefined
let manyServers = false

// waitUntil: Vercel серверро то рафтани сигнал хомӯш намекунад.
export function sendToUser(userId: string, name: string, data: unknown) {
  waitUntil(deliver(userId, name, data).catch((error) => console.error(error)))
  if (!manyServers) return
  // Ба серверҳои дигар мефиристем ва ҷавоб намепурсем: сервери бекор дар Vercel ҷавоб намедиҳад.
  io?.serverSideEmit('deliver', userId, name, data)
  waitUntil(wait(1000))
}

// Дар Vercel якчанд сервер ҳаст. Онҳо сигналро ба ҳамдигар тавассути Postgres медиҳанд.
// Дар компютер як сервер аст, адаптер лозим нест.
function connectServers(server: Server) {
  const connectionString = process.env.DATABASE_URL_UNPOOLED
  if (!connectionString) return
  const pool = new pg.Pool({ connectionString, max: 2 })
  pool.on('error', (error) => console.error(error))
  attachDatabasePool(pool)
  server.adapter(createAdapter(pool, { errorHandler: (error) => console.error(error) }))
  server.on('deliver', (userId: string, name: string, data: unknown) => {
    deliver(userId, name, data).catch((error) => console.error(error))
  })
  manyServers = true
}

// Браузер бо cookie-и сеанс пайваст мешавад. Хонаро (room) сервер интихоб мекунад.
export function startEvents(httpServer: HttpServer) {
  io = new Server(httpServer, {
    path: '/api/socket.io',
    addTrailingSlash: false,
    serveClient: false,
  })
  connectServers(io)
  startOnline(io)
  io.use(async (socket, next) => {
    try {
      const token = getSessionToken(socket.request.headers.cookie)
      const userId = token ? await findUserId(token) : null
      if (!userId) return next(new Error('UNAUTHORIZED'))
      socket.data.token = token
      socket.data.userId = userId
      await socket.join(`user:${userId}`)
      next()
    } catch (error) {
      console.error(error)
      next(new Error('SERVER_ERROR'))
    }
  })
  return io
}

// Ба вкладкаҳои ҳамин сервер. Пеш аз ҳар сигнал сеансро месанҷем: баромада бошад, пайвастро мебандем.
async function deliver(userId: string, name: string, data: unknown) {
  const ids = io?.sockets.adapter.rooms.get(`user:${userId}`) ?? []
  for (const id of [...ids]) {
    const el = io?.sockets.sockets.get(id)
    if (!el) continue
    if (await findUserId(el.data.token)) el.emit(name, data)
    else el.disconnect(true)
  }
}
