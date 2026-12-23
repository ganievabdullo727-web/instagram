import type { ErrorCode, FollowRequestPage } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { notReady } from '../../lib/not-ready.js'

// 003 · Подписки и доступ · Dev 1 · Abdullo
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// Этими четырьмя функциями пользуются 002, 004, 006–009, 011 и 013. Имена и поля не меняйте без них.
// Удаление, архив и срок Story каждый модуль проверяет у себя.

// Условие Prisma «автора видно»: это я, профиль открыт или моя подписка одобрена.
// Пример: prisma.post.findMany({ where: { archivedAt: null, author: visibleAuthor(userId) } })
// Критерии: 003-AC8, 003-AC9
export function visibleAuthor(userId: string): Prisma.UserWhereInput {
  return notReady('003 visibleAuthor', { userId })
}

// То же правило для одного владельца. Критерии: 003-AC8, 003-AC9
export async function canSeeContent(viewerId: string, ownerId: string): Promise<boolean> {
  return notReady('003 canSeeContent', { viewerId, ownerId })
}

// Можно ли сейчас писать этому человеку. Первое сообщение закрытому профилю — только после одобрения.
// Запись ChatRestriction запрещает писать обоим. Критерии: 003-AC6, 003-AC7, 003-AC11
export async function canSendMessage(senderId: string, recipientId: string): Promise<boolean> {
  return notReady('003 canSendMessage', { senderId, recipientId })
}

// Вызывает 002 внутри своей транзакции. Закрыли профиль — подписчики остаются.
// Открыли — ожидающие заявки и ChatRestriction этого владельца удалить. Критерии: 003-AC10, 003-AC11
export async function changePrivacy(
  tx: Prisma.TransactionClient,
  ownerId: string,
  isPrivate: boolean,
): Promise<void> {
  return notReady('003 changePrivacy', { tx, ownerId, isPrivate })
}

// PUT /api/follows/:userId · 003-AC1, 003-AC2, 003-AC5, 003-AC6, 003-AC7, 003-AC13
// Открытый профиль — сразу ACCEPTED, закрытый — PENDING. Повтор ничего не меняет. На себя
// подписаться нельзя. Уведомление FOLLOW или FOLLOW_REQUEST.
export async function followUser(userId: string, targetId: string): Promise<ErrorCode | undefined> {
  return notReady('003 followUser', { userId, targetId })
}

// DELETE /api/follows/:userId · 003-AC1, 003-AC2, 003-AC5, 003-AC6, 003-AC7, 003-AC13
// Отписка или отмена своей заявки. Отписка от закрытого профиля при наличии диалога создаёт
// ChatRestriction.
export async function unfollowUser(
  userId: string,
  targetId: string,
): Promise<ErrorCode | undefined> {
  return notReady('003 unfollowUser', { userId, targetId })
}

// GET /api/follow-requests · 003-AC3, 003-AC4
// Заявки ко мне со статусом PENDING, новые сверху.
export async function getFollowRequests(
  userId: string,
  cursor?: string,
): Promise<FollowRequestPage> {
  return notReady('003 getFollowRequests', { userId, cursor })
}

// PUT /api/follow-requests/:requestId · 003-AC3, 003-AC4, 003-AC5, 003-AC12
// Одобрить может только владелец профиля. Снять ChatRestriction. Уведомления: заявителю
// REQUEST_ACCEPTED.
export async function acceptFollowRequest(
  userId: string,
  requestId: string,
): Promise<ErrorCode | undefined> {
  return notReady('003 acceptFollowRequest', { userId, requestId })
}

// DELETE /api/follow-requests/:requestId · 003-AC3, 003-AC4, 003-AC5, 003-AC12
// Отклонить: удалить заявку. Чужая заявка — NOT_FOUND.
export async function rejectFollowRequest(
  userId: string,
  requestId: string,
): Promise<ErrorCode | undefined> {
  return notReady('003 rejectFollowRequest', { userId, requestId })
}

// DELETE /api/me/followers/:userId · 003-AC14
// Удалить своего подписчика. Дальше действуют правила отписки.
export async function removeFollower(
  userId: string,
  targetId: string,
): Promise<ErrorCode | undefined> {
  return notReady('003 removeFollower', { userId, targetId })
}
