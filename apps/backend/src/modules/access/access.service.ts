import type { ErrorCode, FollowRequestPage } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'

// 003 · Подписки и доступ · Dev 1 · Abdullo
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../lib/prisma.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
// Порядок работы и общие функции: docs/backend.md

// Этими четырьмя функциями пользуются 002, 004, 006–009, 011 и 013. Имена и поля не меняйте без них.
// Удаление, архив и срок Story каждый модуль проверяет у себя.

function participants(a: string, b: string) {
  return a < b ? { firstUserId: a, secondUserId: b } : { firstUserId: b, secondUserId: a }
}

// Условие Prisma «автора видно»: это я, профиль открыт или моя подписка одобрена.
// Пример: prisma.post.findMany({ where: { archivedAt: null, author: visibleAuthor(userId) } })
// Критерии: 003-AC8, 003-AC9
export function visibleAuthor(userId: string): Prisma.UserWhereInput {
  return {
    OR: [
      { id: userId },
      { isPrivate: false },
      { followers: { some: { followerId: userId, status: 'ACCEPTED' } } },
    ],
  }
}

// То же правило для одного владельца. Критерии: 003-AC8, 003-AC9
export async function canSeeContent(viewerId: string, ownerId: string): Promise<boolean> {
  const owner = await prisma.user.findFirst({
    where: { id: ownerId, ...visibleAuthor(viewerId) },
    select: { id: true },
  })
  return !!owner
}

// Можно ли сейчас писать этому человеку. Первое сообщение закрытому профилю — только после одобрения.
// Запись ChatRestriction запрещает писать обоим. Критерии: 003-AC6, 003-AC7, 003-AC11
export async function canSendMessage(senderId: string, recipientId: string): Promise<boolean> {
  if (senderId === recipientId) return false
  const chat = await prisma.conversation.findUnique({
    where: { firstUserId_secondUserId: participants(senderId, recipientId) },
    select: { _count: { select: { restrictions: true } } },
  })
  if (chat) return chat._count.restrictions === 0
  return canSeeContent(senderId, recipientId)
}

// Вызывает 002 внутри своей транзакции. Закрыли профиль — подписчики остаются.
// Открыли — ожидающие заявки и ChatRestriction этого владельца удалить. Критерии: 003-AC10, 003-AC11
export async function changePrivacy(
  tx: Prisma.TransactionClient,
  ownerId: string,
  isPrivate: boolean,
): Promise<void> {
  await tx.user.update({ where: { id: ownerId }, data: { isPrivate } })
  if (isPrivate) return
  await tx.follow.deleteMany({ where: { ownerId, status: 'PENDING' } })
  await tx.chatRestriction.deleteMany({ where: { ownerId } })
}

// Блокировка только на время транзакции. Изменение приватности берёт ту же строку через UPDATE.
async function lockOwner(tx: Prisma.TransactionClient, id: string) {
  const rows = await tx.$queryRaw<
    { isPrivate: boolean }[]
  >`SELECT "isPrivate" FROM "User" WHERE id = ${id}::uuid FOR UPDATE`
  return rows[0]
}

// PUT /api/follows/:userId · 003-AC1, 003-AC2, 003-AC5, 003-AC6, 003-AC7, 003-AC13
// Открытый профиль — сразу ACCEPTED, закрытый — PENDING. Повтор ничего не меняет. На себя
// подписаться нельзя. Уведомление FOLLOW или FOLLOW_REQUEST.
export async function followUser(userId: string, targetId: string): Promise<ErrorCode | undefined> {
  if (userId === targetId.toLowerCase()) return 'VALIDATION'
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
// Отписка или отмена своей заявки. Отписка от закрытого профиля при наличии диалога создаёт
// ChatRestriction.
export async function unfollowUser(
  userId: string,
  targetId: string,
): Promise<ErrorCode | undefined> {
  await endFollow(userId, targetId, true)
  return undefined
}

// GET /api/follow-requests · 003-AC3, 003-AC4
// Заявки ко мне со статусом PENDING, новые сверху.
export async function getFollowRequests(
  userId: string,
  cursor?: string,
): Promise<FollowRequestPage> {
  const rows = await prisma.follow.findMany({
    where: { ownerId: userId, status: 'PENDING', ...olderThan(cursor) },
    select: {
      id: true,
      createdAt: true,
      follower: { select: { id: true, username: true, fullName: true, avatarId: true } },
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
// Одобрить может только владелец профиля. Снять ChatRestriction. Уведомления: заявителю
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
// Отклонить: удалить заявку. Чужая заявка — NOT_FOUND.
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
// Удалить своего подписчика. Дальше действуют правила отписки.
export async function removeFollower(
  userId: string,
  targetId: string,
): Promise<ErrorCode | undefined> {
  const removed = await endFollow(targetId, userId, false)
  if (!removed) return 'NOT_FOUND'
}
