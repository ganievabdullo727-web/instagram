import { randomUUID } from 'node:crypto'
import type { Comment, CommentPage, CreateCommentInput, ErrorCode } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notifyMentions } from '../notifications/mentions.js'
import { createNotification, sendEvent } from '../notifications/notifications.events.js'
import { findTarget, getCommentPage, visibleComment, type CommentTarget } from './comments.data.js'

// Комментарийҳои пост ё Reel, бе ҷавобҳо.
export async function getComments(
  userId: string,
  target: CommentTarget,
  cursor?: string,
): Promise<CommentPage | ErrorCode> {
  const item = await findTarget(prisma, userId, target)
  if (!item) return 'NOT_FOUND'
  if (item.commentsDisabled) return 'COMMENTS_DISABLED'
  return getCommentPage(userId, { ...target, parentId: null }, cursor)
}

// Ҷавобҳо ба як комментарий.
export async function getReplies(
  userId: string,
  commentId: string,
  cursor?: string,
): Promise<CommentPage | ErrorCode> {
  const comment = await prisma.comment.findFirst({
    where: { id: commentId, ...visibleComment(userId) },
    select: { post: { select: { commentsDisabled: true } } },
  })
  if (!comment) return 'NOT_FOUND'
  if (comment.post?.commentsDisabled) return 'COMMENTS_DISABLED'
  return getCommentPage(userId, { parentId: commentId }, cursor)
}

// Комментарий ё ҷавоб менависем ва ба соҳибаш хабар медиҳем.
export async function createComment(
  userId: string,
  target: CommentTarget,
  input: CreateCommentInput,
): Promise<Comment | ErrorCode> {
  const { text, parentId } = input
  const result = await prisma.$transaction(async (tx) => {
    const item = await findTarget(tx, userId, target)
    if (!item) return 'NOT_FOUND'
    if (item.commentsDisabled) return 'COMMENTS_DISABLED'

    let recipientId = item.authorId
    if (parentId) {
      const parent = await tx.comment.findFirst({
        where: { id: parentId, ...target },
        select: { authorId: true },
      })
      if (!parent) return 'NOT_FOUND'
      recipientId = parent.authorId
    }
    const comment = await tx.comment.create({
      data: { ...target, authorId: userId, text, parentId },
      include: { author: { select: userCard } },
    })
    const kind = parentId ? ('REPLY' as const) : ('COMMENT' as const)
    const notice = { kind, actorId: userId, recipientId, ...target, commentId: comment.id }
    if (recipientId !== userId) await createNotification(tx, notice)

    // Ба онҳое, ки бо @ навишта шудаанд, алоҳида хабар меравад.
    const mentions = await notifyMentions(tx, {
      actorId: userId,
      ownerId: item.authorId,
      text,
      skipId: recipientId,
      target: { ...target, commentId: comment.id },
    })
    return { comment, notices: recipientId === userId ? mentions : [notice, ...mentions] }
  })
  if (typeof result === 'string') return result

  const { comment, notices } = result
  for (const el of notices) sendEvent({ ...el, id: randomUUID(), targetId: comment.id })
  return {
    id: comment.id,
    postId: comment.postId,
    reelId: comment.reelId,
    parentId: comment.parentId,
    author: comment.author,
    text: comment.text,
    createdAt: comment.createdAt.toISOString(),
    liked: false,
    likeCount: 0,
    replyCount: 0,
  }
}

// Танҳо комментарийи худро нест мекунем. Ҷавобҳояш як зина боло мераванд.
export async function deleteComment(
  userId: string,
  commentId: string,
): Promise<ErrorCode | undefined> {
  return prisma.$transaction(
    async (tx) => {
      const comment = await tx.comment.findFirst({
        where: { id: commentId, authorId: userId, ...visibleComment(userId) },
        select: { parentId: true, post: { select: { commentsDisabled: true } } },
      })
      if (!comment) return 'NOT_FOUND'
      if (comment.post?.commentsDisabled) return 'COMMENTS_DISABLED'

      await tx.comment.updateMany({
        where: { parentId: commentId },
        data: { parentId: comment.parentId },
      })
      await tx.comment.delete({ where: { id: commentId, authorId: userId } })
    },
    { isolationLevel: 'Serializable' },
  )
}
