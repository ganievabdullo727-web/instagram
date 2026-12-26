import { randomUUID } from 'node:crypto'
import type { ErrorCode, FollowRequestPage } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { notBlocked, participants } from './access.service.js'

// Сатрро танҳо дар вақти транзаксия банд мекунем, то приватность ҳамзамон иваз нашавад.
async function lockOwner(tx: Prisma.TransactionClient, id: string) {
  const rows = await tx.$queryRaw<
    { isPrivate: boolean }[]
  >`SELECT "isPrivate" FROM "User" WHERE id = ${id}::uuid FOR UPDATE`
  return rows[0]
}

// PUT /api/follows/:userId · 003-AC1, 003-AC2, 003-AC5, 003-AC6, 003-AC7, 003-AC13
// Профили кушода — дарҳол ACCEPTED, пӯшида — PENDING. Такрор чизеро иваз намекунад. Ба худ
// обуна шудан мумкин не. Хабар: FOLLOW ё FOLLOW_REQUEST.
export async function followUser(userId: string, targetId: string): Promise<ErrorCode | undefined> {
  if (userId === targetId.toLowerCase()) return 'VALIDATION'
  // Блок бошад, обуна шудан намешавад.
  const open = await prisma.user.count({ where: { id: targetId, ...notBlocked(userId) } })
  if (open === 0) return 'NOT_FOUND'
  const result = await prisma.$transaction(async (tx) => {
    const owner = await lockOwner(tx, targetId)
    if (!owner) return 'NOT_FOUND'
    const { count } = await tx.follow.createMany({
      data: [
        { ownerId: targetId, followerId: userId, status: owner.isPrivate ? 'PENDING' : 'ACCEPTED' },
      ],
      skipDuplicates: true,
    })
    if (!count) return
    const notice = {
      actorId: userId,
      recipientId: targetId,
      kind: owner.isPrivate ? ('FOLLOW_REQUEST' as const) : ('FOLLOW' as const),
    }
    await createNotification(tx, notice)
    return notice
  })
  if (result === 'NOT_FOUND') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: userId })
}

async function endFollow(followerId: string, ownerId: string, cancelPending: boolean) {
  return prisma.$transaction(async (tx) => {
    const owner = await lockOwner(tx, ownerId)
    if (!owner) return false
    if (cancelPending) {
      const cancelled = await tx.follow.deleteMany({
        where: { ownerId, followerId, status: 'PENDING' },
      })
      if (cancelled.count) return true
    }
    const removed = await tx.follow.deleteMany({
      where: { ownerId, followerId, status: 'ACCEPTED' },
    })
    if (!removed.count) return false
    if (owner.isPrivate) {
      const chat = await tx.conversation.findUnique({
        where: { firstUserId_secondUserId: participants(ownerId, followerId) },
        select: { id: true },
      })
      if (chat)
        await tx.chatRestriction.createMany({
          data: [{ conversationId: chat.id, ownerId }],
          skipDuplicates: true,
        })
    }
    return true
  })
}

// DELETE /api/follows/:userId · 003-AC1, 003-AC2, 003-AC5, 003-AC6, 003-AC7, 003-AC13
// Аз обуна мебароем ё заявкаро бармегардонем. Аз профили пӯшида баромад ва чат бошад, менависем
// ChatRestriction.
export async function unfollowUser(
  userId: string,
  targetId: string,
): Promise<ErrorCode | undefined> {
  await endFollow(userId, targetId, true)
  return undefined
}

// GET /api/follow-requests · 003-AC3, 003-AC4
// Заявкаҳо ба ман (PENDING), навҳо дар боло.
export async function getFollowRequests(
  userId: string,
  cursor?: string,
): Promise<FollowRequestPage> {
  const rows = await prisma.follow.findMany({
    where: { ownerId: userId, status: 'PENDING', ...olderThan(cursor) },
    select: {
      id: true,
      createdAt: true,
      follower: { select: userCard },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 21,
  })
  return {
    items: rows
      .slice(0, 20)
      .map((el) => ({ id: el.id, user: el.follower, createdAt: el.createdAt.toISOString() })),
    nextCursor: rows.length > 20 ? makeCursor(rows[19]) : null,
  }
}

// PUT /api/follow-requests/:requestId · 003-AC3, 003-AC4, 003-AC5, 003-AC12
// Танҳо соҳиби профил қабул мекунад. ChatRestriction нест мешавад. Хабар: ба заявкадиҳанда
// REQUEST_ACCEPTED.
export async function acceptFollowRequest(
  userId: string,
  requestId: string,
): Promise<ErrorCode | undefined> {
  const result = await prisma.$transaction(async (tx) => {
    await lockOwner(tx, userId)
    const where = { id: requestId, ownerId: userId }
    const row = await tx.follow.findUnique({ where, select: { status: true, followerId: true } })
    if (!row) return 'NOT_FOUND'
    if (row.status === 'ACCEPTED') return
    const changed = await tx.follow.updateMany({
      where: { ...where, status: 'PENDING' },
      data: { status: 'ACCEPTED' },
    })
    if (!changed.count) {
      const current = await tx.follow.findUnique({ where, select: { status: true } })
      if (!current) return 'NOT_FOUND'
      return
    }
    await tx.chatRestriction.deleteMany({
      where: { ownerId: userId, conversation: participants(userId, row.followerId) },
    })
    const notice = {
      recipientId: row.followerId,
      actorId: userId,
      kind: 'REQUEST_ACCEPTED' as const,
    }
    await createNotification(tx, notice)
    return notice
  })
  if (result === 'NOT_FOUND') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: userId })
}

// DELETE /api/follow-requests/:requestId · 003-AC3, 003-AC4, 003-AC5, 003-AC12
// Рад кардан: заявкаро нест мекунем. Заявкаи бегона — NOT_FOUND.
export async function rejectFollowRequest(
  userId: string,
  requestId: string,
): Promise<ErrorCode | undefined> {
  const changed = await prisma.follow.deleteMany({
    where: { id: requestId, ownerId: userId, status: 'PENDING' },
  })
  if (!changed.count) return 'NOT_FOUND'
}

// DELETE /api/me/followers/:userId · 003-AC14
// Обуначии худро мебарорем. Баъд қоидаи баромадан аз обуна кор мекунад.
export async function removeFollower(
  userId: string,
  targetId: string,
): Promise<ErrorCode | undefined> {
  const removed = await endFollow(targetId, userId, false)
  if (!removed) return 'NOT_FOUND'
}
