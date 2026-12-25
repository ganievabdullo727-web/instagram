import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import type { ReactNode } from 'react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { errorMessages } from '@/lib/error-messages'
import { pickLanguage, translate } from './language'
import PreferencesForm from './PreferencesForm'
import PreferencesProvider from './PreferencesProvider'

const refresh = vi.fn()
const setTheme = vi.fn()
vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh }) }))
vi.mock('next-themes', () => ({
  ThemeProvider: ({ children }: { children: ReactNode }) => children,
  useTheme: () => ({ theme: 'system', setTheme }),
}))

beforeEach(() => {
  document.cookie = 'language=; path=/; max-age=0'
})

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

test.each([
  ['ru-RU,ru;q=0.9', 'ru'],
  ['en-US,en;q=0.9,ru;q=0.8', 'en'],
])('[015-AC1] без ручного выбора %s открывает %s', (accepted, language) => {
  expect(pickLanguage(undefined, accepted)).toBe(language)
})

test('[015-AC2] неподдерживаемый язык браузера открывает русский интерфейс', () => {
  expect(pickLanguage(undefined, 'fr-FR,fr;q=0.9,en;q=0.8')).toBe('ru')
  expect(pickLanguage(undefined, null)).toBe('ru')
  expect(pickLanguage('fr', 'fr-FR')).toBe('ru')
})

test('[015-AC4] ручной выбор важнее языка браузера', () => {
  expect(pickLanguage('ru', 'en-US,en')).toBe('ru')
  expect(pickLanguage('en', 'ru-RU,ru')).toBe('en')
})

test('[015-AC3] ошибки сервера переведены, чужой текст остаётся как есть', () => {
  for (const el of Object.values(errorMessages)) {
    expect(translate('en', el)).not.toMatch(/[А-Яа-яЁё]/)
    expect(translate('ru', el)).toBe(el)
  }
  expect(translate('en', 'Удалить запись')).toBe('Delete recording')
  expect(translate('en', 'Чат {name}', { name: 'Удалить' })).toBe('Chat Удалить')
  expect(translate('en', 'Текст пользователя')).toBe('Текст пользователя')
})

test('[015-AC3][015-AC5] выбор языка и темы сохраняется раздельно', async () => {
  render(
    <PreferencesProvider language="en">
      <PreferencesForm />
    </PreferencesProvider>,
  )
  expect(await screen.findByRole('radio', { name: 'Same as device', checked: true })).toBeTruthy()
  expect(document.documentElement.lang).toBe('en')

  fireEvent.click(screen.getByRole('radio', { name: 'Русский' }))
  expect(document.cookie).toContain('language=ru')
  expect(refresh).toHaveBeenCalledTimes(1)
  expect(setTheme).not.toHaveBeenCalled()

  fireEvent.click(screen.getByRole('radio', { name: 'Dark' }))
  expect(setTheme).toHaveBeenCalledWith('dark')
  expect(document.cookie).toContain('language=ru')
  expect(refresh).toHaveBeenCalledTimes(1)
})
