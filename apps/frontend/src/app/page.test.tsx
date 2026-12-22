import React from 'react'
import { render, screen } from '@testing-library/react'
import { test, expect } from 'vitest'
import Home from './page'
test('страница запуска', () => {
  render(<Home />)
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Instagram')
})
