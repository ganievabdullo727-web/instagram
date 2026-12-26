import { render, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import SettingsPage from './page'

vi.mock('@/features/preferences/preferences.server', () => ({
  getText: async () => (value: string) => value,
}))

vi.mock('@/features/account/account.server', () => ({ getCurrentUser: async () => null }))

test('[014-AC6] из настроек доступны профиль, пароль, язык, тема и выход', async () => {
  render(await SettingsPage())
  expect(screen.getByRole('link', { name: 'Редактировать профиль' }).getAttribute('href')).toBe(
    '/settings/profile',
  )
  expect(screen.getByRole('link', { name: 'Смена пароля' }).getAttribute('href')).toBe(
    '/settings/password',
  )
  expect(screen.getByRole('link', { name: 'Язык и тема' }).getAttribute('href')).toBe(
    '/settings/preferences',
  )
  expect(screen.getByRole('button', { name: 'Выйти' })).toBeTruthy()
})
