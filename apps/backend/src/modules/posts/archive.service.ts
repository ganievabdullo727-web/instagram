import type { ErrorCode, GridItem, GridPage } from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'

// PUT /api/posts/:postId/archive · 006-AC8, 006-AC9, 006-AC10
// Записать archivedAt. Только автор.
export async function archivePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  const { count } = await prisma.post.updateMany({
    where: { id: postId, authorId: userId, archivedAt: null },
    data: { archivedAt: new Date() },
  })

  if (count > 0) return

  const archived = await prisma.post.findFirst({
    where: { id: postId, authorId: userId, archivedAt: { not: null } },
    select: { id: true },
  })

  if (!archived) return 'NOT_FOUND'
}

// DELETE /api/posts/:postId/archive · 006-AC8, 006-AC9, 006-AC10
// Очистить archivedAt. Дату createdAt, лайки и комментарии не менять.
export async function restorePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  const { count } = await prisma.post.updateMany({
    where: { id: postId, authorId: userId },
    data: { archivedAt: null },
  })

  if (count === 0) return 'NOT_FOUND'
}

// GET /api/me/archive · 006-AC9
// Мои посты с заполненным archivedAt.
export async function getPostArchive(userId: string, cursor?: string): Promise<GridPage> {
  const posts = await prisma.post.findMany({
    where: {
      authorId: userId,
      archivedAt: { not: null },
      media: { some: {} },
      ...olderThan(cursor),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 21,
    select: {
      id: true,
      createdAt: true,
      media: {
        orderBy: { position: 'asc' },
        take: 1,
        select: { mediaId: true, media: { select: { kind: true } } },
      },
      _count: { select: { media: true } },
    },
  })

  const page = posts.slice(0, 20)
  const items: GridItem[] = page.map((el) => ({
    id: el.id,
    type: 'POST',
    mediaId: el.media[0].mediaId,
    mediaKind: el.media[0].media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
    mediaCount: el._count.media,
    createdAt: el.createdAt.toISOString(),
  }))

  return {
    items,
    nextCursor: posts.length > 20 ? makeCursor(page[page.length - 1]) : null,
  }
}
