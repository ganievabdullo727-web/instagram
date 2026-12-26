import type { GridItem } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

export type GridRow = { id: string; type: GridItem['type']; createdAt: Date }

type GridAccess = {
  author: Prisma.UserWhereInput
  saved?: { some: { userId: string } }
}

// Аз рӯи ID-ҳо плиткаҳои сетка месозем. Он чизе, ки access иҷозат намедиҳад, намебарояд.
export async function getGrid(page: GridRow[], access: GridAccess): Promise<GridItem[]> {
  const postIds = page.filter((el) => el.type === 'POST').map((el) => el.id)
  const reelIds = page.filter((el) => el.type === 'REEL').map((el) => el.id)
  const posts = await prisma.post.findMany({
    where: { ...access, id: { in: postIds }, archivedAt: null, media: { some: {} } },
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
  const reels = await prisma.reel.findMany({
    where: { ...access, id: { in: reelIds } },
    select: { id: true, mediaId: true, createdAt: true },
  })

  const postItems: GridItem[] = posts.map((el) => ({
    id: el.id,
    type: 'POST',
    mediaId: el.media[0].mediaId,
    mediaKind: el.media[0].media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
    mediaCount: el._count.media,
    createdAt: el.createdAt.toISOString(),
  }))
  const reelItems: GridItem[] = reels.map((el) => ({
    id: el.id,
    type: 'REEL',
    mediaId: el.mediaId,
    mediaKind: 'VIDEO',
    mediaCount: 1,
    createdAt: el.createdAt.toISOString(),
  }))

  const items = [...postItems, ...reelItems]
  return page
    .map((el) => items.find((item) => item.id === el.id && item.type === el.type))
    .filter((el) => el !== undefined)
}
