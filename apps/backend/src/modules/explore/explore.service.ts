import type { ErrorCode, GridItem, GridPage } from '@instagram/shared'
import { makeCursor, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'

const pageSize = 20

interface GridRow {
  id: string
  type: GridItem['type']
  createdAt: Date
}

async function getGrid(userId: string, page: GridRow[], saved: boolean): Promise<GridItem[]> {
  const author = visibleAuthor(userId)
  const access = saved
    ? { author, saved: { some: { userId } } }
    : { author: { ...author, isPrivate: false } }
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

export async function getExplore(userId: string, cursor?: string): Promise<GridPage> {
  const last = cursor ? readCursor(cursor) : null
  const [, , lastType, nextId, nextType] = cursor?.split('_') ?? []

  // Из двух записей на границе берём ту, что сейчас выше.
  // Уже показанную исключаем, балл остаётся в базе.
  const rows = await prisma.$queryRaw<GridRow[]>`
    WITH ranked AS (
      SELECT p.id::text AS id, 'POST' AS type, p."createdAt",
        (SELECT count(*) FROM "PostLike" WHERE "postId" = p.id)
        + CASE WHEN p."commentsDisabled" THEN 0
          ELSE (SELECT count(*) FROM "Comment" WHERE "postId" = p.id) END AS score
      FROM "Post" p
      JOIN "User" u ON u.id = p."authorId"
      WHERE NOT u."isPrivate" AND p."archivedAt" IS NULL
        AND EXISTS (SELECT 1 FROM "PostMedia" WHERE "postId" = p.id)

      UNION ALL

      SELECT r.id::text, 'REEL', r."createdAt",
        (SELECT count(*) FROM "ReelLike" WHERE "reelId" = r.id)
      FROM "Reel" r
      JOIN "User" u ON u.id = r."authorId"
      WHERE NOT u."isPrivate"
    ),
    boundary AS (
      SELECT score, "createdAt", id, type FROM ranked
      WHERE (id, type) = (${nextId ?? null}, ${nextType ?? null})
         OR (id, type) = (${last?.id ?? null}, ${lastType ?? null})
      ORDER BY score DESC, "createdAt" DESC, id DESC, type DESC
      LIMIT 1
    )
    SELECT r.id, r.type, r."createdAt"
    FROM ranked r LEFT JOIN boundary b ON true
    WHERE ${!last} OR (
      (r.id, r.type) <> (${last?.id ?? null}, ${lastType ?? null})
      AND CASE WHEN b.id IS NULL THEN
        (r."createdAt", r.id) < (${last?.createdAt ?? null}::timestamptz, ${last?.id ?? null})
      ELSE
        (r.score, r."createdAt", r.id, r.type) <= (b.score, b."createdAt", b.id, b.type)
      END
    )
    ORDER BY r.score DESC, r."createdAt" DESC, r.id DESC, r.type DESC
    LIMIT ${pageSize + 1}
  `

  const page = rows.slice(0, pageSize)
  const end = page[page.length - 1]
  const next = rows[pageSize]
  return {
    items: await getGrid(userId, page, false),
    nextCursor: next ? makeCursor(end) + '_' + end.type + '_' + next.id + '_' + next.type : null,
  }
}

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
    items: await getGrid(userId, page, true),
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
