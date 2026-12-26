import { setTimeout as wait } from 'node:timers/promises'
import type { LiveSignalEvent } from '@instagram/shared'
import { waitUntil } from '@vercel/functions'
import type { Server, Socket } from 'socket.io'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { visibleAuthor } from '../access/access.service.js'
import { findUserId } from '../account/account.service.js'
import { sendToUser } from '../notifications/notifications.events.js'
import { addViewer, countPeople, endLive, isInLive, removeViewer } from './live.service.js'

// Видео рост аз браузери соҳиб ба браузери бинанда меравад, сервер танҳо сигнал мерасонад.
// Барои ҳамин бинандаҳо кам: ҳар бинанда ба телефони соҳиб як вазни иловагӣ аст.
const maxViewers = 12
// Алоқа канда шавад, соҳиб ҳамин қадар вақт дорад, ки баргардад.
const returnTime = 15_000

const liveSignal = z.object({
  liveId: z.uuid(),
  kind: z.enum(['JOIN', 'OFFER', 'ANSWER', 'COMMENT', 'LIKE', 'LEAVE']),
  // Соҳиб OFFER-ро ба кадом бинанда мефиристад.
  to: z.uuid().optional(),
  data: z.string().max(100_000).optional(),
})
type Signal = z.infer<typeof liveSignal>

const room = (liveId: string) => 'live:' + liveId

async function sendCount(io: Server, liveId: string) {
  // Соҳиб худаш бинанда нест.
  const count = Math.max(0, (await countPeople(liveId)) - 1)
  io.to(room(liveId)).emit('live-count', { liveId, count })
}

async function handleSignal(io: Server, socket: Socket, signal: Signal) {
  const { userId } = socket.data
  const { liveId, kind, to } = signal
  if (kind === 'LEAVE') {
    await leaveLive(io, socket, liveId)
    return
  }
  const live = await prisma.live.findFirst({
    where: { id: liveId, endedAt: null, host: visibleAuthor(userId) },
    select: { hostId: true },
  })
  const user = await prisma.user.findUnique({ where: { id: userId }, select: userCard })
  if (!live || !user) {
    socket.emit('live', { liveId, kind: 'END' })
    return
  }
  const isHost = live.hostId === userId
  const event: LiveSignalEvent = { liveId, kind, data: signal.data, user }

  if (kind === 'JOIN') {
    if (!isHost && (await countPeople(liveId)) > maxViewers) {
      socket.emit('live', { liveId, kind: 'FULL' })
      return
    }
    await socket.join(room(liveId))
    socket.data.liveId = liveId
    socket.data.isHost = isHost
    await addViewer(liveId, userId)
    if (!isHost) sendToUser(live.hostId, 'live', event)
    await sendCount(io, liveId)
    return
  }
  // Ба эфир надаромада, комментарий ё лайк фиристодан мумкин не.
  if (!socket.rooms.has(room(liveId))) return
  if (kind === 'OFFER' && isHost && to) sendToUser(to, 'live', event)
  if (kind === 'ANSWER' && !isHost) sendToUser(live.hostId, 'live', event)
  if (kind === 'COMMENT') {
    const text = (signal.data ?? '').trim().slice(0, 300)
    if (text) io.to(room(liveId)).emit('live', { ...event, data: text })
  }
  if (kind === 'LIKE') io.to(room(liveId)).emit('live', { ...event, data: undefined })
}

// Соҳиб баромад — эфир барои ҳама тамом. Бинанда баромад — танҳо шумора кам мешавад.
async function leaveLive(io: Server, socket: Socket, liveId: string) {
  const { userId, isHost } = socket.data
  if (socket.data.liveId !== liveId) return
  socket.data.liveId = undefined
  await socket.leave(room(liveId))
  if (isHost) {
    await endLive(userId, liveId)
    io.to(room(liveId)).emit('live', { liveId, kind: 'END' })
    return
  }
  await removeViewer(liveId, userId)
  await sendCount(io, liveId)
}

// Vercel ҳар чанд дақиқа алоқаро мебандад, браузер дарҳол бармегардад. Соҳиб набаргашт — тамом.
async function handleGone(io: Server, socket: Socket) {
  const { userId, isHost, liveId } = socket.data
  if (!liveId) return
  if (isHost) {
    await removeViewer(liveId, userId)
    await wait(returnTime)
    if (await isInLive(liveId, userId)) return
  }
  await leaveLive(io, socket, liveId)
}

export function startLiveEvents(io: Server) {
  io.on('connection', (socket) => {
    socket.on('live', async (data: unknown) => {
      try {
        const signal = liveSignal.safeParse(data)
        if (!signal.success) return
        if (await findUserId(socket.data.token)) await handleSignal(io, socket, signal.data)
        else socket.disconnect(true)
      } catch (error) {
        console.error(error)
      }
    })

    socket.on('disconnect', () => {
      waitUntil(handleGone(io, socket).catch((error) => console.error(error)))
    })
  })
}
