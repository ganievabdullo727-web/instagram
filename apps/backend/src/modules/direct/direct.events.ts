import type { CallEvent, PresenceEvent, TypingEvent } from '@instagram/shared'
import type { Server, Socket } from 'socket.io'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { canSendMessage } from '../access/access.service.js'
import { findUserId } from '../account/account.service.js'
import { sendToUser } from '../notifications/notifications.events.js'
import { isOnline, setOffline, setOnline } from '../notifications/online.js'
import { canWrite, findChat, myConversations } from './direct.data.js'

// 011 · Direct · Dev 3 · Daler
// Присутствие и «печатает…» живут только в Socket.IO, в базу не пишутся.

// Получают только те, с кем у человека есть диалог, 011-AC12.
async function sendPresence(userId: string) {
  const event: PresenceEvent = { userId, online: await isOnline(userId) }
  const conversations = await prisma.conversation.findMany({
    where: { title: null, ...myConversations(userId) },
    select: { firstUserId: true, secondUserId: true },
  })
  for (const el of conversations) {
    const partnerId = el.firstUserId === userId ? el.secondUserId : el.firstUserId
    if (partnerId) sendToUser(partnerId, 'presence', event)
  }
}

// Диалог и право писать проверяются при каждом сигнале, 011-AC16.
async function sendTyping(userId: string, conversationId: string) {
  const chat = await findChat(userId, conversationId)
  if (!chat || !(await canWrite(userId, chat))) return
  const event: TypingEvent = { conversationId, userId }
  for (const el of chat.recipientIds) sendToUser(el, 'typing', event)
}

const callSignal = z.object({
  conversationId: z.uuid(),
  callId: z.uuid(),
  kind: z.enum(['RING', 'ACCEPT', 'OFFER', 'ANSWER', 'DECLINE', 'BUSY', 'END']),
  video: z.boolean(),
  data: z.string().max(100_000).optional(),
})
const callUser = { select: { id: true, username: true, fullName: true, avatarId: true } }

// Звонок. Сервер проверяет диалог и право писать, затем передаёт сигнал. В базу ничего не пишется.
async function sendCall(socket: Socket, signal: z.infer<typeof callSignal>) {
  const { userId } = socket.data
  const conversation = await prisma.conversation.findFirst({
    where: { id: signal.conversationId, ...myConversations(userId) },
    select: { firstUser: callUser, secondUser: callUser },
  })
  if (!conversation) return
  const { firstUser, secondUser } = conversation
  // Дар гурӯҳ занг нест.
  if (!firstUser || !secondUser) return
  const isFirst = firstUser.id === userId
  const user = isFirst ? firstUser : secondUser
  const partner = isFirst ? secondUser : firstUser
  const event: CallEvent = { ...signal, user }

  // Завершить звонок можно всегда, даже если право писать пропало во время разговора.
  const allowed = signal.kind === 'END' || (await canSendMessage(userId, partner.id))
  if (!allowed || (signal.kind === 'RING' && !(await isOnline(partner.id)))) {
    socket.emit('call', { ...event, kind: 'UNAVAILABLE', user: partner })
    return
  }
  sendToUser(partner.id, 'call', event)
  // Остальные вкладки ответившего перестают звонить.
  if (['ACCEPT', 'DECLINE', 'BUSY'].includes(signal.kind)) {
    socket.to(`user:${userId}`).emit('call', { ...event, kind: 'TAKEN' })
  }
}

// Вызывает server.ts после startEvents.
export function startDirectEvents(io: Server) {
  io.on('connection', async (socket) => {
    const { userId, token } = socket.data

    socket.on('disconnect', async () => {
      try {
        await setOffline(userId)
        if (!(await isOnline(userId))) await sendPresence(userId)
      } catch (error) {
        console.error(error)
      }
    })

    socket.on('typing', async (data: unknown) => {
      try {
        const conversationId = z.uuid().safeParse(data)
        if (!conversationId.success) return
        if (await findUserId(token)) await sendTyping(userId, conversationId.data)
        else socket.disconnect(true)
      } catch (error) {
        console.error(error)
      }
    })

    socket.on('call', async (data: unknown) => {
      try {
        const signal = callSignal.safeParse(data)
        if (!signal.success) return
        if (await findUserId(token)) await sendCall(socket, signal.data)
        else socket.disconnect(true)
      } catch (error) {
        console.error(error)
      }
    })

    try {
      await setOnline([userId])
      await sendPresence(userId)
    } catch (error) {
      console.error(error)
    }
  })
}
