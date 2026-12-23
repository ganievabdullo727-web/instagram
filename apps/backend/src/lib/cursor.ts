// Курсор списков из даты и ID, правило R-053. Удаление самой записи его не ломает.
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

// Условие для Prisma: записи старше курсора. Сортировка: createdAt desc, id desc.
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
