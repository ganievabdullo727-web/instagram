import type { ErrorCode, NotificationPage } from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 012 · Уведомления · Dev 3 · Daler
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/notifications · 012-AC5, 012-AC6, 012-AC8
// Мои уведомления и число непрочитанных. Объект больше недоступен — его ID отдать как null.
export async function getNotifications(userId: string, cursor?: string): Promise<NotificationPage> {
  return notReady('012 getNotifications', { userId, cursor })
}

// PATCH /api/notifications/:notificationId/read · 012-AC5, 012-AC9
// Поставить readAt один раз. Чужое — NOT_FOUND.
export async function readNotification(
  userId: string,
  notificationId: string,
): Promise<ErrorCode | undefined> {
  return notReady('012 readNotification', { userId, notificationId })
}
