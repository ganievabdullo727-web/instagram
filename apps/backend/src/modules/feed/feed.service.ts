import type {
  Comment,
  CommentPage,
  CreateCommentInput,
  ErrorCode,
  FeedPage,
  UserCardPage,
} from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 007 · Лента, лайки, комментарии · Dev 2 · Murod
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/feed · 007-AC1, 007-AC2, 007-AC3, 007-AC13
// Активные посты с условием visibleAuthor. По 20, сначала новые, при равном времени по ID.
export async function getFeed(userId: string, cursor?: string): Promise<FeedPage> {
  return notReady('007 getFeed', { userId, cursor })
}

// PUT /api/posts/:postId/like · 007-AC4, 007-AC5, 007-AC11
// createMany с skipDuplicates. Новый лайк на чужой пост — уведомление POST_LIKE в той же
// транзакции.
export async function setPostLike(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return notReady('007 setPostLike', { userId, postId })
}

// DELETE /api/posts/:postId/like · 007-AC4, 007-AC5, 007-AC11
// Удалить только свой лайк.
export async function removePostLike(
  userId: string,
  postId: string,
): Promise<ErrorCode | undefined> {
  return notReady('007 removePostLike', { userId, postId })
}

// GET /api/posts/:postId/likes · 007-AC15
// Кто поставил лайк. Счётчик скрыт, а смотрит не автор — FORBIDDEN.
export async function getPostLikes(
  userId: string,
  postId: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  return notReady('007 getPostLikes', { userId, postId, cursor })
}

// GET /api/posts/:postId/comments · 007-AC6, 007-AC9, 007-AC10
// Комментарии без parentId. Обсуждение отключено — COMMENTS_DISABLED.
export async function getComments(
  userId: string,
  postId: string,
  cursor?: string,
): Promise<CommentPage | ErrorCode> {
  return notReady('007 getComments', { userId, postId, cursor })
}

// GET /api/comments/:commentId/replies · 007-AC6, 007-AC9, 007-AC10
// Ответы на один комментарий. Правила те же.
export async function getReplies(
  userId: string,
  commentId: string,
  cursor?: string,
): Promise<CommentPage | ErrorCode> {
  return notReady('007 getReplies', { userId, commentId, cursor })
}

// POST /api/posts/:postId/comments · 007-AC6, 007-AC9, 007-AC12
// Комментарий или ответ. parentId должен быть из этого же поста. Уведомление COMMENT автору
// поста или REPLY автору комментария.
export async function createComment(
  userId: string,
  postId: string,
  input: CreateCommentInput,
): Promise<Comment | ErrorCode> {
  return notReady('007 createComment', { userId, postId, input })
}

// DELETE /api/comments/:commentId · 007-AC7, 007-AC8
// Удалить только свой комментарий. Автор поста чужой комментарий не удаляет.
export async function deleteComment(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  return notReady('007 deleteComment', { userId, commentId })
}

// PUT /api/comments/:commentId/like · 007-AC4, 007-AC5, 007-AC11
// Как у поста: один лайк от человека, уведомление COMMENT_LIKE.
export async function setCommentLike(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  return notReady('007 setCommentLike', { userId, commentId })
}

// DELETE /api/comments/:commentId/like · 007-AC4, 007-AC5, 007-AC11
// Удалить только свой лайк.
export async function removeCommentLike(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  return notReady('007 removeCommentLike', { userId, commentId })
}
