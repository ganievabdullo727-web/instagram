import { randomUUID } from 'node:crypto'
import type { ErrorCode } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { visibleComment } from './comments.data.js'

// Лайк ба комментарий: аз як кас як лайк, такрор чизеро иваз намекунад.
export async function setCommentLike(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  const result = await prisma.$transaction(async (tx) => {
    const comment = await tx.comment.findFirst({
      where: { id: commentId, ...visibleComment(userId) },
      select: {
        authorId: true,
        postId: true,
        reelId: true,
        post: { select: { commentsDisabled: true } },
      },
    })
    if (!comment) return 'NOT_FOUND'
    if (comment.post?.commentsDisabled) return 'COMMENTS_DISABLED'
    const { count } = await tx.commentLike.createMany({
      data: [{ userId, commentId }],
      skipDuplicates: true,
    })
    if (count === 0 || comment.authorId === userId) return

    const notice = {
      kind: 'COMMENT_LIKE' as const,
      actorId: userId,
      recipientId: comment.authorId,
      postId: comment.postId ?? undefined,
      reelId: comment.reelId ?? undefined,
      commentId,
    }
    await createNotification(tx, notice)
    return notice
  })
  if (typeof result === 'string') return result
  if (result) sendEvent({ ...result, id: randomUUID(), targetId: commentId })
}

// Танҳо лайки худро мегирем.
export async function removeCommentLike(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, ...visibleComment(userId) },
    select: { post: { select: { commentsDisabled: true } } },
  })
  if (!comment) return 'NOT_FOUND'
  if (comment.post?.commentsDisabled) return 'COMMENTS_DISABLED'
  await prisma.commentLike.deleteMany({ where: { userId, commentId } })
}
