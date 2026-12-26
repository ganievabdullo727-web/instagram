import type { LiveSignalEvent } from '@instagram/shared'
import type { Server, Socket } from 'socket.io'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { visibleAuthor } from '../access/access.service.js'
import { findUserId } from '../account/account.service.js'
import { sendToUser } from '../notifications/notifications.events.js'
import { endLive } from './live.service.js'

// Видео рост аз браузери соҳиб ба браузери бинанда меравад, сервер танҳо сигнал мерасонад.
// Барои ҳамин бинандаҳо кам: ҳар бинанда ба телефони соҳиб як вазни иловагӣ аст.
const maxViewers = 12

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
  const sockets = await io.in(room(liveId)).fetchSockets()
  const people = new Set(sockets.map((el) => el.data.userId))
  // Соҳиб худаш бинанда нест.
  io.to(room(liveId)).emit('live-count', { liveId, count: Math.max(0, people.size - 1) })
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
    const viewers = await io.in(room(liveId)).fetchSockets()
    if (!isHost && viewers.length > maxViewers) {
      socket.emit('live', { liveId, kind: 'FULL' })
      return
    }
    await socket.join(room(liveId))
    socket.data.liveId = liveId
    socket.data.isHost = isHost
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
  await sendCount(io, liveId)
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

    socket.on('disconnect', async () => {
      try {
        if (socket.data.liveId) await leaveLive(io, socket, socket.data.liveId)
      } catch (error) {
        console.error(error)
      }
    })
  })
}
