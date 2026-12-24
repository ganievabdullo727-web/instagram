import type { UserCard } from '@instagram/shared'
import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import SearchBox from './SearchBox'
import { clearSearchHistory, deleteSearch, getSearchHistory, searchUsers } from './search.api'

vi.mock('./search.api', () => ({
  clearSearchHistory: vi.fn(),
  deleteSearch: vi.fn(),
  getSearchHistory: vi.fn(),
  searchUsers: vi.fn(),
}))

beforeEach(() => {
  vi.mocked(getSearchHistory).mockResolvedValue([])
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

const card = { id: '1', username: 'demo-user', fullName: 'Демо Пользователь', avatarId: null }

test('[004-AC1] карточка точного результата ведёт в профиль пользователя', async () => {
  const profile = { ...card, username: 'demo.user' }
  vi.mocked(searchUsers).mockResolvedValueOnce([profile])
  render(<SearchBox />)

  fireEvent.change(screen.getByRole('searchbox', { name: 'Поиск пользователей' }), {
    target: { value: 'demo.user' },
  })
  expect(await screen.findByText('demo.user')).toBeTruthy()
  const profileLink = screen.getByRole('link', { name: /demo\.user/ })
  expect(profileLink.getAttribute('href')).toBe('/profile/demo.user')
})

test('[004-AC3] пустой результат удаляет прежние карточки даже при позднем ответе', async () => {
  const slow: { finish?: (users: UserCard[]) => void } = {}
  const response = new Promise<UserCard[]>((resolve) => {
    slow.finish = resolve
  })
  vi.mocked(searchUsers)
    .mockResolvedValueOnce([card])
    .mockReturnValueOnce(response)
    .mockResolvedValueOnce([])

  render(<SearchBox />)
  const field = screen.getByRole('searchbox', { name: 'Поиск пользователей' })
  fireEvent.change(field, { target: { value: 'demo' } })
  expect(screen.getByRole('status').textContent).toBe('Ищем пользователей…')
  expect(await screen.findByText('demo-user')).toBeTruthy()

  fireEvent.change(field, { target: { value: 'поздний ответ' } })
  expect(screen.queryByText('demo-user')).toBeNull()
  await waitFor(() => expect(searchUsers).toHaveBeenCalledWith('поздний ответ'))

  fireEvent.change(field, { target: { value: 'никого нет' } })
  expect(await screen.findByText('Ничего не найдено.')).toBeTruthy()
  await act(async () => {
    slow.finish?.([{ ...card, username: 'late-user' }])
    await response
  })
  expect(screen.queryByText('late-user')).toBeNull()
  expect(screen.getByRole('status').textContent).toBe('Ничего не найдено.')
})

test('[004-AC3] очистка отменяет отложенный запрос и убирает состояние ожидания', async () => {
  vi.useFakeTimers()
  try {
    render(<SearchBox />)
    const field = screen.getByRole('searchbox', { name: 'Поиск пользователей' })
    fireEvent.change(field, { target: { value: 'demo' } })
    fireEvent.click(screen.getByRole('button', { name: 'Очистить запрос' }))
    await act(async () => vi.advanceTimersByTime(350))
    expect(searchUsers).not.toHaveBeenCalled()
    expect(screen.queryByRole('status')).toBeNull()
  } finally {
    vi.useRealTimers()
  }
})

test('[004-AC3] после ошибки можно повторить текущий запрос', async () => {
  vi.mocked(searchUsers).mockResolvedValueOnce(null).mockResolvedValueOnce([card])
  render(<SearchBox />)
  fireEvent.change(screen.getByRole('searchbox', { name: 'Поиск пользователей' }), {
    target: { value: 'demo' },
  })
  expect((await screen.findByRole('alert')).textContent).toContain('Не удалось выполнить поиск.')
  fireEvent.click(screen.getByRole('button', { name: 'Повторить поиск' }))
  expect(await screen.findByText('demo-user')).toBeTruthy()
  expect(searchUsers).toHaveBeenNthCalledWith(2, 'demo')
})

const recentSearches = [
  { id: 'new', query: 'demo.user', createdAt: '2026-12-25T10:01:00Z' },
  { id: 'old', query: 'Демо Пользователь', createdAt: '2026-12-25T10:00:00Z' },
]

test('[004-AC4] [004-AC5] [004-AC6] удалить одну запись и очистить оставшуюся историю', async () => {
  vi.mocked(getSearchHistory).mockResolvedValue(recentSearches)
  vi.mocked(deleteSearch).mockResolvedValue(undefined)
  vi.mocked(clearSearchHistory).mockResolvedValue(undefined)
  render(<SearchBox />)

  fireEvent.click(await screen.findByRole('button', { name: 'Удалить запрос «demo.user»' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Отмена' }))
  expect(deleteSearch).not.toHaveBeenCalled()

  fireEvent.click(await screen.findByRole('button', { name: 'Удалить запрос «demo.user»' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Удалить' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(deleteSearch).toHaveBeenCalledExactlyOnceWith('new')
  expect(screen.queryByRole('button', { name: 'demo.user' })).toBeNull()
  expect(screen.getByRole('button', { name: 'Демо Пользователь' })).toBeTruthy()

  fireEvent.click(screen.getByRole('button', { name: 'Очистить всё' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'Очистить' }))
  expect(await screen.findByText('История поиска пуста.')).toBeTruthy()
  expect(clearSearchHistory).toHaveBeenCalledTimes(1)
})

test('[004-AC5] при ошибке удаления запись остаётся, подтверждение можно повторить', async () => {
  vi.mocked(getSearchHistory).mockResolvedValue(recentSearches)
  vi.mocked(deleteSearch).mockResolvedValueOnce('SERVER_ERROR').mockResolvedValueOnce(undefined)
  render(<SearchBox />)

  fireEvent.click(await screen.findByRole('button', { name: 'Удалить запрос «demo.user»' }))
  const dialog = within(screen.getByRole('alertdialog'))
  fireEvent.click(dialog.getByRole('button', { name: 'Удалить' }))
  expect((await dialog.findByRole('alert')).textContent).toContain('Повторите попытку.')
  fireEvent.click(dialog.getByRole('button', { name: 'Удалить' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(deleteSearch).toHaveBeenCalledTimes(2)
  expect(screen.queryByRole('button', { name: 'demo.user' })).toBeNull()
})

test('[004-AC4] недавний запрос снова запускает поиск и возвращает фокус в поле', async () => {
  vi.mocked(getSearchHistory).mockResolvedValue(recentSearches)
  vi.mocked(searchUsers).mockResolvedValue([card])
  render(<SearchBox />)

  fireEvent.click(await screen.findByRole('button', { name: 'demo.user' }))
  const field = screen.getByRole<HTMLInputElement>('searchbox', { name: 'Поиск пользователей' })
  expect(field.value).toBe('demo.user')
  expect(document.activeElement).toBe(field)
  await waitFor(() => expect(searchUsers).toHaveBeenCalledExactlyOnceWith('demo.user'))
})

test('[004-AC4] история перечитывается после завершения уже отправленного запроса', async () => {
  const slow: { finish?: (users: UserCard[]) => void } = {}
  const response = new Promise<UserCard[]>((resolve) => {
    slow.finish = resolve
  })
  vi.mocked(getSearchHistory).mockResolvedValueOnce([]).mockResolvedValueOnce(recentSearches)
  vi.mocked(searchUsers).mockReturnValueOnce(response)
  render(<SearchBox />)

  expect(await screen.findByText('История поиска пуста.')).toBeTruthy()
  fireEvent.change(screen.getByRole('searchbox', { name: 'Поиск пользователей' }), {
    target: { value: 'demo.user' },
  })
  await waitFor(() => expect(searchUsers).toHaveBeenCalledWith('demo.user'))
  fireEvent.click(screen.getByRole('button', { name: 'Очистить запрос' }))
  expect(getSearchHistory).toHaveBeenCalledTimes(1)
  await act(async () => {
    slow.finish?.([])
    await response
  })
  expect(await screen.findByRole('button', { name: 'demo.user' })).toBeTruthy()
  expect(getSearchHistory).toHaveBeenCalledTimes(2)
})

test('[004-AC4] повтор чтения истории после ошибки сохраняет фокус в разделе', async () => {
  vi.mocked(getSearchHistory)
    .mockReset()
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce(recentSearches)
  render(<SearchBox />)

  const retry = await screen.findByRole('button', { name: 'Повторить' })
  retry.focus()
  fireEvent.click(retry)
  expect(document.activeElement).toBe(screen.getByRole('heading', { name: 'История поиска' }))
  expect(await screen.findByRole('button', { name: 'demo.user' })).toBeTruthy()
})
