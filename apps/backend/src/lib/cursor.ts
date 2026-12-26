// Курсори рӯйхат: сана ва ID, R-053. Худи сабт нест шавад ҳам, вайрон намешавад.
export type Cursor = { createdAt: Date; id: string }

export function makeCursor(item: Cursor) {
  return `${item.createdAt.toISOString()}_${item.id}`
}

export function readCursor(text: string): Cursor | null {
  const [date, id] = text.split('_')
  const createdAt = new Date(date)
  if (!id || Number.isNaN(createdAt.getTime())) return null
  return { createdAt, id }
}

// Шарт барои Prisma: сабтҳои аз курсор кӯҳнатар. Тартиб: createdAt desc, id desc.
export function olderThan(text?: string) {
  const cursor = text ? readCursor(text) : null
  if (!cursor) return {}
  return {
    OR: [
      { createdAt: { lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, id: { lt: cursor.id } },
    ],
  }
}
