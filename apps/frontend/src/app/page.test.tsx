import React from 'react'
import { cleanup, render, screen } from '@testing-library/react'
import { afterEach, test, expect, vi } from 'vitest'
import Home from './page'
vi.mock('@/features/feed/FeedScreen', () => ({ default: () => <section aria-label="Лента" /> }))
afterEach(cleanup)

test('[007-AC1] страница запуска', () => {
  render(<Home />)
  expect(screen.getByRole('region', { name: 'Лента' })).toBeTruthy()
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Instagram')
})
