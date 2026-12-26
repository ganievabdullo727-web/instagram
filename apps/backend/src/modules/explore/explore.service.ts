import { randomUUID } from 'node:crypto'
import type { GridPage } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'
import { getGrid, type GridRow } from './grid.js'

const pageSize = 20

interface ExploreRow extends GridRow {
  score: bigint
}

interface ExploreCursor {
  id: string
  userId: string
  expiresAt: number
  last: ExploreRow
  postIds: string[]
  reelIds: string[]
}

const cursorLifetime = 30 * 60 * 1000
const cursorLimit = 200
let cursors: ExploreCursor[] = []

export async function getExplore(userId: string, cursor?: string): Promise<GridPage> {
  const now = Date.now()
  cursors = cursors.filter((el) => el.expiresAt > now)
  const current = cursors.find((el) => el.id === cursor && el.userId === userId)
  const postIds = current?.postIds ?? []
  const reelIds = current?.reelIds ?? []

  // Рейтинг меняется. Отбираем только ещё не показанные посты и Reels.
  const rows = await prisma.$queryRaw<ExploreRow[]>`
    SELECT p.id::text AS id, 'POST' AS type, p."createdAt",
      (SELECT count(*) FROM "PostLike" WHERE "postId" = p.id)
      + CASE WHEN p."commentsDisabled" THEN 0
        ELSE (SELECT count(*) FROM "Comment" WHERE "postId" = p.id) END AS score
    FROM "Post" p
    JOIN "User" u ON u.id = p."authorId"
    WHERE NOT u."isPrivate" AND u."bannedAt" IS NULL
      AND NOT EXISTS (SELECT 1 FROM "Block" b
        WHERE (b."blockerId" = u.id AND b."blockedId" = ${userId}::uuid)
          OR (b."blockerId" = ${userId}::uuid AND b."blockedId" = u.id)) AND p."archivedAt" IS NULL
      AND p.id <> ALL(${postIds}::uuid[])
      AND EXISTS (SELECT 1 FROM "PostMedia" WHERE "postId" = p.id)

    UNION ALL

    SELECT r.id::text, 'REEL', r."createdAt",
      (SELECT count(*) FROM "ReelLike" WHERE "reelId" = r.id)
    FROM "Reel" r
    JOIN "User" u ON u.id = r."authorId"
    WHERE NOT u."isPrivate" AND u."bannedAt" IS NULL
      AND NOT EXISTS (SELECT 1 FROM "Block" b
        WHERE (b."blockerId" = u.id AND b."blockedId" = ${userId}::uuid)
          OR (b."blockerId" = ${userId}::uuid AND b."blockedId" = u.id)) AND r.id <> ALL(${reelIds}::uuid[])

    ORDER BY score DESC, "createdAt" DESC, id DESC, type DESC
    LIMIT ${pageSize + 1}
  `

  const page = rows.slice(0, pageSize)
  const items = await getGrid(page, { author: { ...visibleAuthor(userId), isPrivate: false } })
  if (rows.length <= pageSize) return { items, nextCursor: null }

  // Дата, ID и исходный балл остаются на сервере. Клиент получает только ключ.
  const next: ExploreCursor = {
    id: randomUUID(),
    userId,
    expiresAt: Date.now() + cursorLifetime,
    last: page[page.length - 1],
    postIds: [...postIds, ...items.filter((el) => el.type === 'POST').map((el) => el.id)],
    reelIds: [...reelIds, ...items.filter((el) => el.type === 'REEL').map((el) => el.id)],
  }
  cursors = [next, ...cursors].slice(0, cursorLimit)
  return { items, nextCursor: next.id }
}
