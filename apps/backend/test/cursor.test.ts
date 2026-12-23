import { expect, it } from 'vitest'
import { makeCursor, olderThan, readCursor } from '../src/lib/cursor.js'

const item = { createdAt: new Date('2026-12-24T10:00:00.123Z'), id: 'b' }

it('курсор читается обратно без потерь', () => {
  expect(readCursor(makeCursor(item))).toEqual(item)
})

it('испорченный курсор отклоняется', () => {
  expect(readCursor('мусор')).toBeNull()
  expect(readCursor('2026-12-24T10:00:00.123Z')).toBeNull()
})

it('без курсора условия нет, с курсором берутся записи старше', () => {
  expect(olderThan()).toEqual({})
  expect(olderThan(makeCursor(item))).toEqual({
    OR: [{ createdAt: { lt: item.createdAt } }, { createdAt: item.createdAt, id: { lt: 'b' } }],
  })
})
