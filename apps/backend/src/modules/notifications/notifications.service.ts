import type { ErrorCode, NotificationPage } from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'

const pageSize = 20
const storyLifetime = 24 * 60 * 60 * 1000

// 012 · Уведомления · Dev 3 · Daler
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/notifications · 012-AC5, 012-AC6, 012-AC8
// Мои уведомления и число непрочитанных. Объект больше недоступен — его ID отдать как null.
export async function getNotifications(userId: string, cursor?: string): Promise<NotificationPage> {
  const rows = await prisma.notification.findMany({
    where: { recipientId: userId, ...olderThan(cursor) },
    select: {
      id: true,
      kind: true,
      postId: true,
      storyId: true,
      reelId: true,
      createdAt: true,
      readAt: true,
      actor: { select: { id: true, username: true, fullName: true, avatarId: true } },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
  })
  const page = rows.slice(0, pageSize)

  // Право на пост, Story и Reel проверяется при каждой выдаче.
  const author = visibleAuthor(userId)
  const select = { id: true }
  const posts = await prisma.post.findMany({
    where: { id: { in: page.flatMap((el) => el.postId ?? []) }, archivedAt: null, author },
    select,
  })
  const stories = await prisma.story.findMany({
    where: {
      id: { in: page.flatMap((el) => el.storyId ?? []) },
      createdAt: { gt: new Date(Date.now() - storyLifetime) },
      author,
    },
    select,
  })
  const reels = await prisma.reel.findMany({
    where: { id: { in: page.flatMap((el) => el.reelId ?? []) }, author },
    select,
  })

  return {
    items: page.map((el) => ({
      id: el.id,
      kind: el.kind,
      actor: el.actor,
      postId: posts.find((post) => post.id === el.postId)?.id ?? null,
      storyId: stories.find((story) => story.id === el.storyId)?.id ?? null,
      reelId: reels.find((reel) => reel.id === el.reelId)?.id ?? null,
      createdAt: el.createdAt.toISOString(),
      read: !!el.readAt,
    })),
    nextCursor: rows.length > pageSize ? makeCursor(page[pageSize - 1]) : null,
    unreadCount: await prisma.notification.count({ where: { recipientId: userId, readAt: null } }),
  }
}

// PATCH /api/notifications/:notificationId/read · 012-AC5, 012-AC9
// Поставить readAt один раз. Чужое — NOT_FOUND.
export async function readNotification(
  userId: string,
  notificationId: string,
): Promise<ErrorCode | undefined> {
  const where = { id: notificationId, recipientId: userId }
  const { count } = await prisma.notification.updateMany({
    where: { ...where, readAt: null },
    data: { readAt: new Date() },
  })
  if (count) return
  const row = await prisma.notification.findFirst({ where, select: { id: true } })
  if (!row) return 'NOT_FOUND'
}
