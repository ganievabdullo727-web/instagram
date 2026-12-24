import { render, screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import SettingsPage from './page'

test('[014-AC6] из настроек доступны редактирование профиля, смена пароля и выход', () => {
  render(<SettingsPage />)
  expect(screen.getByRole('link', { name: 'Редактировать профиль' }).getAttribute('href')).toBe(
    '/settings/profile',
  )
  expect(screen.getByRole('link', { name: 'Смена пароля' }).getAttribute('href')).toBe(
    '/settings/password',
  )
  expect(screen.getByRole('button', { name: 'Выйти' })).toBeTruthy()
})
