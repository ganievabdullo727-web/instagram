import type {
  Comment,
  CommentPage,
  CreateCommentInput,
  ErrorCode,
  FeedPage,
  UserCardPage,
} from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { makeCursor, olderThan, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'

// 007 · Лента, лайки, комментарии · Dev 2 · Murod
const pageSize = 20
const userFields = { id: true, username: true, fullName: true, avatarId: true }

// GET /api/feed · 007-AC1, 007-AC2, 007-AC3, 007-AC13
// Активные посты с условием visibleAuthor. По 20, сначала новые, при равном времени по ID.
export async function getFeed(userId: string, cursor?: string): Promise<FeedPage> {
  const posts = await prisma.post.findMany({
    where: { archivedAt: null, author: visibleAuthor(userId), ...olderThan(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: {
      author: { select: userFields },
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
    select: { createdAt: true, user: { select: userFields } },
  })
  const page = likes.slice(0, pageSize)
  const end = page[page.length - 1]
  return {
    items: page.map((el) => el.user),
    nextCursor:
      likes.length > pageSize ? makeCursor({ createdAt: end.createdAt, id: end.user.id }) : null,
  }
}

// Для комментариев и ответов одинаковые поля, порядок и курсор.
async function getCommentPage(
  userId: string,
  postId: string,
  parentId: string | null,
  cursor?: string,
): Promise<CommentPage> {
  const rows = await prisma.comment.findMany({
    where: {
      postId,
      parentId,
      ...olderThan(cursor),
      post: { archivedAt: null, commentsDisabled: false, author: visibleAuthor(userId) },
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: {
      author: { select: userFields },
      likes: { where: { userId }, select: { userId: true } },
      _count: { select: { likes: true, replies: true } },
    },
  })
  const page = rows.slice(0, pageSize)
  return {
    items: page.map((el) => ({
      id: el.id,
      postId: el.postId,
      parentId: el.parentId,
      author: el.author,
      text: el.text,
      createdAt: el.createdAt.toISOString(),
      liked: el.likes.length > 0,
      likeCount: el._count.likes,
      replyCount: el._count.replies,
    })),
    nextCursor: rows.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}

// GET /api/posts/:postId/comments · 007-AC6, 007-AC9, 007-AC10
// Комментарии без parentId. Обсуждение отключено — COMMENTS_DISABLED.
export async function getComments(
  userId: string,
  postId: string,
  cursor?: string,
): Promise<CommentPage | ErrorCode> {
  const post = await prisma.post.findFirst({
    where: { id: postId, archivedAt: null, author: visibleAuthor(userId) },
    select: { commentsDisabled: true },
  })
  if (!post) return 'NOT_FOUND'
  if (post.commentsDisabled) return 'COMMENTS_DISABLED'
  return getCommentPage(userId, postId, null, cursor)
}

// GET /api/comments/:commentId/replies · 007-AC6, 007-AC9, 007-AC10
// Ответы на один комментарий. Правила те же.
export async function getReplies(
  userId: string,
  commentId: string,
  cursor?: string,
): Promise<CommentPage | ErrorCode> {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, post: { archivedAt: null, author: visibleAuthor(userId) } },
    select: { postId: true, post: { select: { commentsDisabled: true } } },
  })
  if (!comment) return 'NOT_FOUND'
  if (comment.post.commentsDisabled) return 'COMMENTS_DISABLED'
  return getCommentPage(userId, comment.postId, commentId, cursor)
}

// POST /api/posts/:postId/comments · 007-AC6, 007-AC9, 007-AC12
// Комментарий или ответ. parentId должен быть из этого же поста. Уведомление COMMENT автору
// поста или REPLY автору комментария.
export async function createComment(
  userId: string,
  postId: string,
  input: CreateCommentInput,
): Promise<Comment | ErrorCode> {
  const result = await prisma.$transaction(async (tx) => {
    const post = await tx.post.findFirst({
      where: { id: postId, archivedAt: null, author: visibleAuthor(userId) },
      select: { authorId: true, commentsDisabled: true },
    })
    if (!post) return 'NOT_FOUND'
    if (post.commentsDisabled) return 'COMMENTS_DISABLED'

    let recipientId = post.authorId
    if (input.parentId) {
      const parent = await tx.comment.findFirst({
        where: { id: input.parentId, postId },
        select: { authorId: true },
      })
      if (!parent) return 'NOT_FOUND'
      recipientId = parent.authorId
    }
    const comment = await tx.comment.create({
      data: { postId, authorId: userId, text: input.text, parentId: input.parentId },
      include: { author: { select: userFields } },
    })
    const kind = input.parentId ? ('REPLY' as const) : ('COMMENT' as const)
    const notice = { kind, actorId: userId, recipientId, postId, commentId: comment.id }
    if (recipientId !== userId) await createNotification(tx, notice)
    return { comment, notice }
  })
  if (typeof result === 'string') return result
  const { comment, notice } = result
  if (notice.recipientId !== userId)
    sendEvent({ ...notice, id: randomUUID(), targetId: comment.id })
  return {
    id: comment.id,
    postId,
    parentId: comment.parentId,
    author: comment.author,
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
    liked: false,
    likeCount: 0,
    replyCount: 0,
  }
}

// DELETE /api/comments/:commentId · 007-AC7, 007-AC8
// Удалить только свой комментарий. Автор поста чужой комментарий не удаляет.
export async function deleteComment(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  return prisma.$transaction(
    async (tx) => {
      const comment = await tx.comment.findFirst({
        where: {
          id: commentId,
          authorId: userId,
          post: { archivedAt: null, author: visibleAuthor(userId) },
        },
        select: { parentId: true, postId: true, post: { select: { commentsDisabled: true } } },
      })
      if (!comment) return 'NOT_FOUND'
      if (comment.post.commentsDisabled) return 'COMMENTS_DISABLED'

      // До удаления переносим ответы на уровень выше, иначе сработает каскад.
      await tx.comment.updateMany({
        where: { postId: comment.postId, parentId: commentId },
        data: { parentId: comment.parentId },
      })
      await tx.comment.delete({ where: { id: commentId, authorId: userId } })
    },
    { isolationLevel: 'Serializable' },
  )
}

// PUT /api/comments/:commentId/like · 007-AC4, 007-AC5, 007-AC11
// Как у поста: один лайк от человека, уведомление COMMENT_LIKE.
export async function setCommentLike(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  const result = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.findFirst({
      where: { id: commentId, post: { archivedAt: null, author: visibleAuthor(userId) } },
      select: { authorId: true, postId: true, post: { select: { commentsDisabled: true } } },
    })
    if (!comment) return 'NOT_FOUND'
    if (comment.post.commentsDisabled) return 'COMMENTS_DISABLED'
    const { count } = await tx.commentLike.createMany({
      data: [{ userId, commentId }],
      skipDuplicates: true,
    })
    if (count === 0 || comment.authorId === userId) return
    const notice = {
      kind: 'COMMENT_LIKE' as const,
      actorId: userId,
      recipientId: comment.authorId,
      postId: comment.postId,
      commentId,
    }
    await createNotification(tx, notice)
    return notice
  })
  if (typeof result === 'string') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: commentId })
}

// DELETE /api/comments/:commentId/like · 007-AC4, 007-AC5, 007-AC11
// Удалить только свой лайк.
export async function removeCommentLike(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, post: { archivedAt: null, author: visibleAuthor(userId) } },
    select: { post: { select: { commentsDisabled: true } } },
  })
  if (!comment) return 'NOT_FOUND'
  if (comment.post.commentsDisabled) return 'COMMENTS_DISABLED'
  await prisma.commentLike.deleteMany({
    where: {
      userId,
      commentId,
      comment: {
        post: { archivedAt: null, commentsDisabled: false, author: visibleAuthor(userId) },
      },
    },
  })
}
