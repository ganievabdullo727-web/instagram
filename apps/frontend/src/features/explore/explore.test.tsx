import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { GridItem } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import { getExplorePage, getSavedPage } from './explore.api'
import ExploreGrid from './ExploreGrid'

vi.mock('./explore.api', () => ({ getExplorePage: vi.fn(), getSavedPage: vi.fn() }))

afterEach(cleanup)

test('[008-AC1] недоступное видео показывает ошибку MediaView', async () => {
  const reel: GridItem = {
    id: 'reel',
    type: 'REEL',
    mediaId: 'clip',
    mediaKind: 'VIDEO',
    mediaCount: 1,
    createdAt: '2026-01-01T00:00:00Z',
  }
  render(<ExploreGrid initialPage={{ items: [reel], nextCursor: null }} saved={false} />)
  const link = screen.getByRole('link', { name: 'Reel 1' })
  fireEvent.error(link.querySelectorAll('video')[0])
  expect((await screen.findByRole('status')).textContent).toBe('Файл недоступен.')
})

for (const saved of [false, true]) {
  test('[008-AC2][008-AC9] обновлённая сетка скрывает прежнее превью, saved=' + saved, async () => {
    const post: GridItem = {
      id: 'post',
      type: 'POST',
      mediaId: 'photo',
      mediaKind: 'IMAGE',
      mediaCount: 1,
      createdAt: '2026-01-01T00:00:00Z',
    }
    const page = { items: [post], nextCursor: null }
    vi.mocked(saved ? getSavedPage : getExplorePage).mockResolvedValueOnce(page)
    const { rerender } = render(<ExploreGrid initialPage={null} saved={saved} />)
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
    expect(await screen.findByRole('link')).toBeTruthy()
    rerender(<ExploreGrid initialPage={{ items: [], nextCursor: null }} saved={saved} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('heading')).toBeTruthy()
    rerender(<ExploreGrid initialPage={null} saved={saved} />)
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
  })
}

test('[008-AC9] ошибка списка использует общий текст и оставляет повтор', () => {
  render(<ExploreGrid initialPage={null} saved />)
  expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeTruthy()
})

test('[008-AC3][008-AC5][R-053] повторное чтение первой страницы добавляет только новые карточки', async () => {
  const first: GridItem = {
    id: 'first',
    type: 'REEL',
    mediaId: 'file',
    mediaKind: 'VIDEO',
    mediaCount: 1,
    createdAt: '2026-01-01T00:00:00Z',
  }
  const second = { ...first, id: 'second', mediaId: 'second-file' }
  vi.mocked(getExplorePage).mockResolvedValueOnce({ items: [first, second], nextCursor: null })
  render(<ExploreGrid initialPage={{ items: [first], nextCursor: 'cursor' }} saved={false} />)
  fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
  expect(await screen.findByRole('link', { name: 'Reel 2' })).toBeTruthy()
  expect(screen.getAllByRole('link')).toHaveLength(2)
  expect(screen.queryByRole('button', { name: 'Показать ещё' })).toBeNull()
})
