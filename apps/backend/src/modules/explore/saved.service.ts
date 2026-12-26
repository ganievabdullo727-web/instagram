import type { ErrorCode, GridPage } from '@instagram/shared'
import { makeCursor, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'
import { getGrid, type GridRow } from './grid.js'

const pageSize = 20

export async function getSaved(userId: string, cursor?: string): Promise<GridPage> {
  const last = cursor ? readCursor(cursor) : null
  const lastType = cursor?.split('_')[2]
  const author = visibleAuthor(userId)
  const posts = await prisma.savedPost.findMany({
    where: {
      userId,
      post: { author, archivedAt: null, media: { some: {} } },
      ...(last && {
        OR: [
          { createdAt: { lt: last.createdAt } },
          {
            createdAt: last.createdAt,
            postId: lastType === 'REEL' ? { lte: last.id } : { lt: last.id },
          },
        ],
      }),
    },
    orderBy: [{ createdAt: 'desc' }, { postId: 'desc' }],
    take: pageSize + 1,
    select: { postId: true, createdAt: true },
  })
  const reels = await prisma.savedReel.findMany({
    where: {
      userId,
      reel: { author },
      ...(last && {
        OR: [
          { createdAt: { lt: last.createdAt } },
          { createdAt: last.createdAt, reelId: { lt: last.id } },
        ],
      }),
    },
    orderBy: [{ createdAt: 'desc' }, { reelId: 'desc' }],
    take: pageSize + 1,
    select: { reelId: true, createdAt: true },
  })

  const rows: GridRow[] = [
    ...posts.map((el) => ({ id: el.postId, type: 'POST' as const, createdAt: el.createdAt })),
    ...reels.map((el) => ({ id: el.reelId, type: 'REEL' as const, createdAt: el.createdAt })),
  ]
  const page = [...rows]
    .sort((a, b) => {
      const date = b.createdAt.getTime() - a.createdAt.getTime()
      if (date !== 0) return date
      if (a.id !== b.id) return a.id > b.id ? -1 : 1
      if (a.type === b.type) return 0
      return a.type === 'REEL' ? -1 : 1
    })
    .slice(0, pageSize)
  const end = page[page.length - 1]
  return {
    items: await getGrid(page, { author, saved: { some: { userId } } }),
    nextCursor: rows.length > pageSize ? makeCursor(end) + '_' + end.type : null,
  }
}

export async function savePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return prisma.$transaction(async (tx) => {
    const post = await tx.post.findFirst({
      where: { id: postId, archivedAt: null, author: visibleAuthor(userId) },
      select: { id: true },
    })
    if (!post) return 'NOT_FOUND'
    await tx.savedPost.createMany({ data: [{ userId, postId }], skipDuplicates: true })
  })
}

export async function unsavePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  await prisma.savedPost.deleteMany({ where: { userId, postId } })
  return undefined
}

export async function saveReel(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  return prisma.$transaction(async (tx) => {
    const reel = await tx.reel.findFirst({
      where: { id: reelId, author: visibleAuthor(userId) },
      select: { id: true },
    })
    if (!reel) return 'NOT_FOUND'
    await tx.savedReel.createMany({ data: [{ userId, reelId }], skipDuplicates: true })
  })
}

export async function unsaveReel(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  await prisma.savedReel.deleteMany({ where: { userId, reelId } })
  return undefined
}
