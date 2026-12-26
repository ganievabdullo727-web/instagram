import { randomUUID } from 'node:crypto'
import type { ErrorCode, Live } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notBlocked, visibleAuthor } from '../access/access.service.js'
import { sendEvent } from '../notifications/notifications.events.js'
import { isOnline, onlineSince } from '../notifications/online.js'

const liveFields = {
  id: true,
  title: true,
  startedAt: true,
  host: { select: userCard },
} as const

type LiveRow = { id: string; title: string; startedAt: Date; host: Live['host'] }

function toLive(row: LiveRow): Live {
  return { ...row, startedAt: row.startedAt.toISOString() }
}

// Эфирҳои ҳозираи онҳое, ки ба онҳо обуна ҳастам. Соҳибаш рафта бошад, нишон намедиҳем.
export async function getLives(userId: string): Promise<Live[]> {
  const rows = await prisma.live.findMany({
    where: {
      endedAt: null,
      host: {
        ...notBlocked(userId),
        followers: { some: { followerId: userId, status: 'ACCEPTED' } },
      },
    },
    orderBy: { startedAt: 'desc' },
    take: 20,
    select: liveFields,
  })
  const items: Live[] = []
  for (const el of rows) if (await isOnline(el.host.id)) items.push(toLive(el))
  return items
}

// Эфири як одам аз рӯи номаш.
export async function getLive(userId: string, username: string): Promise<Live | ErrorCode> {
  const row = await prisma.live.findFirst({
    where: { endedAt: null, host: { username, ...visibleAuthor(userId) } },
    orderBy: { startedAt: 'desc' },
    select: liveFields,
  })
  return row ? toLive(row) : 'NOT_FOUND'
}

// Эфирро сар мекунем ва ба обуначиён хабар медиҳем. Эфири кӯҳна пӯшида мешавад.
export async function startLive(userId: string, title: string): Promise<Live> {
  const { live, followers } = await prisma.$transaction(async (tx) => {
    await tx.live.updateMany({
      where: { hostId: userId, endedAt: null },
      data: { endedAt: new Date() },
    })
    const live = await tx.live.create({ data: { hostId: userId, title }, select: liveFields })
    const followers = await tx.follow.findMany({
      where: { ownerId: userId, status: 'ACCEPTED' },
      select: { followerId: true },
    })
    await tx.notification.createMany({
      data: followers.map((el) => ({
        recipientId: el.followerId,
        actorId: userId,
        kind: 'LIVE' as const,
      })),
    })
    return { live, followers }
  })
  for (const el of followers) {
    const { followerId: recipientId } = el
    sendEvent({ id: randomUUID(), kind: 'LIVE', actorId: userId, recipientId, targetId: live.id })
  }
  return toLive(live)
}

// Чанд кас ҳоло дар эфир аст, бо худи соҳиб.
export async function countPeople(liveId: string) {
  return prisma.liveViewer.count({ where: { liveId, user: { onlineAt: { gt: onlineSince() } } } })
}

export async function isInLive(liveId: string, userId: string) {
  return (await prisma.liveViewer.count({ where: { liveId, userId } })) > 0
}

export async function addViewer(liveId: string, userId: string) {
  const id = { liveId, userId }
  await prisma.liveViewer.upsert({ where: { liveId_userId: id }, create: id, update: {} })
}

export async function removeViewer(liveId: string, userId: string) {
  await prisma.liveViewer.deleteMany({ where: { liveId, userId } })
}

export async function endLive(userId: string, liveId: string): Promise<ErrorCode | undefined> {
  const { count } = await prisma.live.updateMany({
    where: { id: liveId, hostId: userId, endedAt: null },
    data: { endedAt: new Date() },
  })
  if (count === 0) return 'NOT_FOUND'
}
