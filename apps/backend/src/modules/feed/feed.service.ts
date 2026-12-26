import type { ErrorCode, FeedPage, UserCardPage } from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { makeCursor, olderThan, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { visibleAuthor } from '../access/access.service.js'

// 007 · Лента, лайки, комментарии · Dev 2 · Murod
const pageSize = 20

// GET /api/feed · 007-AC1, 007-AC2, 007-AC3, 007-AC13
// Активные посты с условием visibleAuthor. По 20, сначала новые, при равном времени по ID.
export async function getFeed(userId: string, cursor?: string): Promise<FeedPage> {
  const posts = await prisma.post.findMany({
    where: { archivedAt: null, author: visibleAuthor(userId), ...olderThan(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: {
      author: { select: userCard },
      media: { orderBy: { position: 'asc' }, include: { media: { select: { kind: true } } } },
      likes: { where: { userId }, select: { userId: true } },
      saved: { where: { userId }, select: { userId: true } },
      _count: { select: { likes: true, comments: true } },
    },
  })
  const page = posts.slice(0, pageSize)
  return {
    items: page.map((el) => ({
      id: el.id,
      author: el.author,
      caption: el.caption,
      createdAt: el.createdAt.toISOString(),
      media: el.media.map((item) => ({
        mediaId: item.mediaId,
        kind: item.media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
      })),
      liked: el.likes.length > 0,
      saved: el.saved.length > 0,
      likeCount: el.hideLikes && el.authorId !== userId ? null : el._count.likes,
      commentCount: el.commentsDisabled ? 0 : el._count.comments,
      commentsDisabled: el.commentsDisabled,
      hideLikes: el.authorId === userId && el.hideLikes,
      archived: false,
    })),
    nextCursor: posts.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}

// PUT /api/posts/:postId/like · 007-AC4, 007-AC5, 007-AC11
// createMany с skipDuplicates. Новый лайк на чужой пост — уведомление POST_LIKE в той же
// транзакции.
export async function setPostLike(userId: string, postId: string): Promise<ErrorCode | undefined> {
  const result = await prisma.$transaction(async (tx) => {
    const post = await tx.post.findFirst({
      where: { id: postId, archivedAt: null, author: visibleAuthor(userId) },
      select: { authorId: true },
    })
    if (!post) return 'NOT_FOUND'
    const { count } = await tx.postLike.createMany({
      data: [{ userId, postId }],
      skipDuplicates: true,
    })
    if (count === 0 || post.authorId === userId) return
    const notice = {
      kind: 'POST_LIKE' as const,
      actorId: userId,
      recipientId: post.authorId,
      postId,
    }
    await createNotification(tx, notice)
    return notice
  })
  if (result === 'NOT_FOUND') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: postId })
}

// DELETE /api/posts/:postId/like · 007-AC4, 007-AC5, 007-AC11
// Удалить только свой лайк.
export async function removePostLike(
  userId: string,
  postId: string,
): Promise<ErrorCode | undefined> {
  const post = await prisma.post.findFirst({
    where: { id: postId, archivedAt: null, author: visibleAuthor(userId) },
    select: { id: true },
  })
  if (!post) return 'NOT_FOUND'
  await prisma.postLike.deleteMany({
    where: { userId, postId, post: { archivedAt: null, author: visibleAuthor(userId) } },
  })
}

// GET /api/posts/:postId/likes · 007-AC15
// Кто поставил лайк. Счётчик скрыт, а смотрит не автор — FORBIDDEN.
export async function getPostLikes(
  userId: string,
  postId: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  const post = await prisma.post.findFirst({
    where: {
      id: postId,
      author: visibleAuthor(userId),
      OR: [{ archivedAt: null }, { authorId: userId }],
    },
    select: { authorId: true, hideLikes: true },
  })
  if (!post) return 'NOT_FOUND'
  if (post.hideLikes && post.authorId !== userId) return 'FORBIDDEN'

  // В PostLike вместо отдельного id вторым ключом служит userId.
  const last = cursor ? readCursor(cursor) : null
  const likes = await prisma.postLike.findMany({
    where: {
      postId,
      post: {
        author: visibleAuthor(userId),
        OR: [{ authorId: userId }, { archivedAt: null, hideLikes: false }],
      },
      ...(last && {
        OR: [
          { createdAt: { lt: last.createdAt } },
          { createdAt: last.createdAt, userId: { lt: last.id } },
        ],
      }),
    },
    orderBy: [{ createdAt: 'desc' }, { userId: 'desc' }],
    take: pageSize + 1,
    select: { createdAt: true, user: { select: userCard } },
  })
  const page = likes.slice(0, pageSize)
  const end = page[page.length - 1]
  return {
    items: page.map((el) => el.user),
    nextCursor:
      likes.length > pageSize ? makeCursor({ createdAt: end.createdAt, id: end.user.id }) : null,
  }
}
