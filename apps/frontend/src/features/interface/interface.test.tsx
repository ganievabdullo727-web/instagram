import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import PageError from '@/app/error'

afterEach(cleanup)

it('[014-AC8] повтор вызывает восстановление страницы', () => {
  const retry = vi.fn()
  render(<PageError retry={retry} />)
  expect(screen.getByRole('alert').textContent).toContain('Не удалось загрузить страницу')
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(retry).toHaveBeenCalledTimes(1)
})
