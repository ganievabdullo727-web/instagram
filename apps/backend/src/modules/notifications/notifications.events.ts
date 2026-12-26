import { randomUUID } from 'node:crypto'
import type { Server as HttpServer } from 'node:http'
import type { LiveEvent, NotificationKind } from '@instagram/shared'
import { Server } from 'socket.io'
import type { Prisma } from '../../generated/prisma/client.js'
import { getSessionToken } from '../../lib/require-user.js'
import { findUserId } from '../account/account.service.js'

// 012 · Dev 3 · Daler. Общий вход для событий. Его вызывают 003, 007, 009 и 011.
// Имена и поля согласованы: меняйте тело функций, а не их вид.

export type NewNotification = {
  recipientId: string
  actorId: string
  kind: NotificationKind
  postId?: string
  commentId?: string
  storyId?: string
  reelId?: string
}

// Запись в базу. Вызывайте внутри той же транзакции, что и лайк, комментарий или подписка.
// Себе самому уведомление не создаётся. Повтор об одном объекте не создаёт вторую запись, даже если
// лайк сняли и поставили снова. Критерии: 012-AC1 — 012-AC4.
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
  // Одобрение заявки: заявитель узнаёт об одобрении, владелец — о новом подписчике, 012-AC4.
  if (input.kind === 'REQUEST_ACCEPTED') {
    const { recipientId, actorId } = input
    await tx.notification.create({
      data: { recipientId: actorId, actorId: recipientId, kind: 'FOLLOW' },
    })
  }
}

// Сигнал в комнату user:<recipientId>. Вызывайте только после завершения транзакции.
// Критерии: 012-AC7, 012-AC8.
export function sendEvent(event: LiveEvent) {
  sendToUser(event.recipientId, 'event', event)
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

// Любой сигнал всем открытым вкладкам человека. Присутствие и «печатает…» шлёт 011.
export function sendToUser(userId: string, name: string, data: unknown) {
  deliver(userId, name, data).catch((error) => console.error(error))
}

// Есть ли у человека хотя бы одно активное подключение, 011-AC12.
export function isOnline(userId: string) {
  return !!io?.sockets.adapter.rooms.has(`user:${userId}`)
}

let io: Server | undefined

// Подключение браузера по cookie сеанса. Комнату выбирает сервер. Вызывает server.ts.
export function startEvents(httpServer: HttpServer) {
  io = new Server(httpServer, {
    path: '/api/socket.io',
    addTrailingSlash: false,
    serveClient: false,
  })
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

// Сеанс проверяется перед каждым сигналом: после выхода или смены пароля соединение закрывается.
async function deliver(userId: string, name: string, data: unknown) {
  if (!io) return
  const sockets = await io.in(`user:${userId}`).fetchSockets()
  for (const el of sockets) {
    if (await findUserId(el.data.token)) el.emit(name, data)
    else el.disconnect(true)
  }
}
