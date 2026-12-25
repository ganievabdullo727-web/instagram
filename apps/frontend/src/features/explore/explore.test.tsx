import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test } from 'vitest'
import type { GridItem } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import ExploreGrid from './ExploreGrid'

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

test('[008-AC9] ошибка списка использует общий текст и оставляет повтор', () => {
  render(<ExploreGrid initialPage={null} saved />)
  expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
  expect(screen.getByRole('button', { name: 'Повторить' })).toBeTruthy()
})
