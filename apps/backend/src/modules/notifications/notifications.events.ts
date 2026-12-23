import type { LiveEvent, NotificationKind } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'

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
// Пока ничего не делает, чтобы 003, 007 и 009 не ждали Daler. Критерии: 012-AC1 — 012-AC4.
// Что написать: tx.notification.create, себе самому уведомление не создавать.
export async function createNotification(tx: Prisma.TransactionClient, input: NewNotification) {
  void tx
  void input
}

// Сигнал в комнату user:<recipientId>. Вызывайте только после завершения транзакции.
// Пока ничего не делает. Критерии: 012-AC7, 012-AC8.
export function sendEvent(event: LiveEvent) {
  void event
}
