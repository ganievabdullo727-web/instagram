import type { GridPage, TagCard } from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'
import { getGrid, type GridRow } from '../explore/grid.js'

const pageSize = 20

// Пост ва Reels бо як хештег, навҳо дар боло.
export async function getTagPage(userId: string, tag: string, cursor?: string): Promise<GridPage> {
  const author = visibleAuthor(userId)
  const query = {
    orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
    take: pageSize + 1,
    select: { id: true, createdAt: true },
  }
  const where = { author, tags: { some: { tag } }, ...olderThan(cursor) }
  const posts = await prisma.post.findMany({
    ...query,
    where: { ...where, archivedAt: null, media: { some: {} } },
  })
  const reels = await prisma.reel.findMany({ ...query, where })

  const rows: GridRow[] = [
    ...posts.map((el) => ({ ...el, type: 'POST' as const })),
    ...reels.map((el) => ({ ...el, type: 'REEL' as const })),
  ]
  const sorted = [...rows].sort((a, b) => {
    const date = b.createdAt.getTime() - a.createdAt.getTime()
    if (date !== 0) return date
    return a.id > b.id ? -1 : 1
  })
  const page = sorted.slice(0, pageSize)
  return {
    items: await getGrid(page, { author }),
    nextCursor: rows.length > pageSize ? makeCursor(page[page.length - 1]) : null,
  }
}

// Хештегҳое, ки бо ин матн сар мешаванд. Танҳо чизҳои барои ман намоёнро мешуморем.
export async function searchTags(userId: string, text: string): Promise<TagCard[]> {
  const author = visibleAuthor(userId)
  const tag = { startsWith: text.replace(/[\\%_]/g, '\\$&') }
  const posts = await prisma.postTag.groupBy({
    by: ['tag'],
    where: { tag, post: { archivedAt: null, author } },
    _count: { tag: true },
    orderBy: { _count: { tag: 'desc' } },
    take: 20,
  })
  const reels = await prisma.reelTag.groupBy({
    by: ['tag'],
    where: { tag, reel: { author } },
    _count: { tag: true },
    orderBy: { _count: { tag: 'desc' } },
    take: 20,
  })
  const tags = [...new Set([...posts, ...reels].map((el) => el.tag))]
  const cards = tags.map((el) => {
    const inPosts = posts.find((item) => item.tag === el)?._count.tag ?? 0
    const inReels = reels.find((item) => item.tag === el)?._count.tag ?? 0
    return { tag: el, count: inPosts + inReels }
  })
  return [...cards].sort((a, b) => b.count - a.count).slice(0, 10)
}
