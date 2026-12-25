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
  const media = { select: { id: true, kind: true } }
  const posts = await prisma.post.findMany({
    where: {
      id: { in: page.map((el) => el.postId).filter((el) => el !== null) },
      archivedAt: null,
      author,
    },
    select: { id: true, media: { select: { media }, orderBy: { position: 'asc' }, take: 1 } },
  })
  const stories = await prisma.story.findMany({
    where: {
      id: { in: page.map((el) => el.storyId).filter((el) => el !== null) },
      createdAt: { gt: new Date(Date.now() - storyLifetime) },
      author,
    },
    select: { id: true, media },
  })
  const reels = await prisma.reel.findMany({
    where: { id: { in: page.map((el) => el.reelId).filter((el) => el !== null) }, author },
    select: { id: true, media },
  })

  const items = page.map((el) => {
    const post = posts.find((item) => item.id === el.postId)
    const story = stories.find((item) => item.id === el.storyId)
    const reel = reels.find((item) => item.id === el.reelId)
    const file = post?.media[0]?.media ?? story?.media ?? reel?.media
    return {
      id: el.id,
      kind: el.kind,
      actor: el.actor,
      postId: post?.id ?? null,
      storyId: story?.id ?? null,
      reelId: reel?.id ?? null,
      media: file ? { mediaId: file.id, kind: file.kind } : null,
      createdAt: el.createdAt.toISOString(),
      read: !!el.readAt,
    }
  })
  return {
    items,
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
