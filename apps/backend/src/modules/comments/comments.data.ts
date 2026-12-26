import type { Comment, CommentPage } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { notBlocked, visibleAuthor } from '../access/access.service.js'

const pageSize = 20

// Комментарий ё ба пост аст, ё ба Reel.
export type CommentTarget = { postId: string } | { reelId: string }

// Комментарийҳое, ки пост ё Reel-и онҳоро мебинам.
export function visibleComment(userId: string): Prisma.CommentWhereInput {
  const author = visibleAuthor(userId)
  return { OR: [{ post: { archivedAt: null, author } }, { reel: { author } }] }
}

// Пост ё Reel-ро меёбем: муаллиф кист ва комментарий кушода аст ё не.
export async function findTarget(
  tx: Prisma.TransactionClient,
  userId: string,
  target: CommentTarget,
) {
  const author = visibleAuthor(userId)
  if ('postId' in target) {
    return tx.post.findFirst({
      where: { id: target.postId, archivedAt: null, author },
      select: { authorId: true, commentsDisabled: true },
    })
  }
  const reel = await tx.reel.findFirst({
    where: { id: target.reelId, author },
    select: { authorId: true },
  })
  return reel && { ...reel, commentsDisabled: false }
}

function commentFields(userId: string) {
  return {
    author: { select: userCard },
    likes: { where: { userId }, select: { userId: true } },
    _count: { select: { likes: true, replies: true } },
  }
}

type CommentRow = Prisma.CommentGetPayload<{ include: ReturnType<typeof commentFields> }>

function toComment(row: CommentRow): Comment {
  return {
    id: row.id,
    postId: row.postId,
    reelId: row.reelId,
    parentId: row.parentId,
    author: row.author,
    text: row.text,
    createdAt: row.createdAt.toISOString(),
    liked: row.likes.length > 0,
    likeCount: row._count.likes,
    replyCount: row._count.replies,
  }
}

// Як саҳифа: 20 комментарий ё ҷавоб, навҳо дар боло. Одамони блокшуда намебароянд.
export async function getCommentPage(
  userId: string,
  where: Prisma.CommentWhereInput,
  cursor?: string,
): Promise<CommentPage> {
  const rows = await prisma.comment.findMany({
    where: { AND: [where, visibleComment(userId), olderThan(cursor)], author: notBlocked(userId) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: commentFields(userId),
  })
  const page = rows.slice(0, pageSize)
  return {
    items: page.map((el) => toComment(el)),
    nextCursor: rows.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}
