import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import type { Notification } from '@instagram/shared'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import NotificationsList from './NotificationsList'
import { listenEvents } from './live-events'
import { getNotificationsPage, readNotification } from './notifications.api'

vi.mock('./notifications.api')
vi.mock('./live-events')

const day = 24 * 60 * 60 * 1000

function notification(id: string, daysAgo: number, read = false): Notification {
  return {
    id,
    kind: 'FOLLOW',
    actor: { id: 'user' + id, username: 'user' + id, fullName: 'Demo', avatarId: null },
    postId: null,
    storyId: null,
    reelId: null,
    media: null,
    createdAt: new Date(Date.now() - daysAgo * day).toISOString(),
    read,
  }
}

function page(items: Notification[]) {
  return { items, nextCursor: null, unreadCount: items.filter((el) => !el.read).length }
}

beforeEach(() => {
  vi.mocked(listenEvents).mockReturnValue(() => {})
})

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('[012-AC10] записи попадают в свои группы, пустая группа не показана', async () => {
  const items = [notification('a', 0), notification('b', 3), notification('c', 30)]
  const { unmount } = render(<NotificationsList initialPage={page(items)} username="me" />)
  const today = await screen.findByRole('region', { name: 'Сегодня' })
  expect(within(today).getByRole('link', { name: /usera/ })).toBeTruthy()
  const week = screen.getByRole('region', { name: 'На этой неделе' })
  expect(within(week).getByRole('link', { name: /userb/ })).toBeTruthy()
  const earlier = screen.getByRole('region', { name: 'Ранее' })
  expect(within(earlier).getByRole('link', { name: /userc/ })).toBeTruthy()
  unmount()

  render(<NotificationsList initialPage={page([notification('b', 3)])} username="me" />)
  expect(await screen.findByRole('region', { name: 'На этой неделе' })).toBeTruthy()
  expect(screen.queryByRole('region', { name: 'Сегодня' })).toBeNull()
  expect(screen.queryByRole('region', { name: 'Ранее' })).toBeNull()
})

test('[012-AC5] отметка меняет одну запись, отказ сервера ничего не меняет', async () => {
  const items = [notification('a', 0), notification('b', 0)]
  render(<NotificationsList initialPage={page(items)} username="me" />)
  const buttons = await screen.findAllByRole('button', { name: 'Отметить прочитанным' })
  vi.mocked(readNotification).mockResolvedValueOnce('SERVER_ERROR').mockResolvedValue(undefined)
  fireEvent.click(buttons[0])
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(screen.getByLabelText('Непрочитанных: 2')).toBeTruthy()

  fireEvent.click(buttons[0])
  expect(await screen.findByLabelText('Непрочитанных: 1')).toBeTruthy()
  expect(screen.getAllByRole('button', { name: 'Отметить прочитанным' })).toHaveLength(1)
  expect(readNotification).toHaveBeenLastCalledWith('a')
})

test('[012-AC7][012-AC8] сигнал и восстановление связи добавляют запись один раз', async () => {
  const first = notification('a', 0)
  render(<NotificationsList initialPage={page([first])} username="me" />)
  const handleChange = vi.mocked(listenEvents).mock.calls[0][0]
  vi.mocked(getNotificationsPage).mockResolvedValue(page([notification('b', 0), first]))
  act(() => handleChange())
  act(() => handleChange())
  expect(await screen.findByRole('link', { name: /userb/ })).toBeTruthy()
  await waitFor(() => expect(getNotificationsPage).toHaveBeenCalledTimes(2))
  expect(screen.getAllByRole('article')).toHaveLength(2)
  expect(screen.getByLabelText('Непрочитанных: 2')).toBeTruthy()
})

test('[012-AC8] пустой список и ошибка загрузки различаются', async () => {
  const { unmount } = render(<NotificationsList initialPage={page([])} username="me" />)
  expect(await screen.findByText('Действия с вашими публикациями')).toBeTruthy()
  unmount()
  render(<NotificationsList initialPage={null} username="me" />)
  expect((await screen.findByRole('alert')).textContent).toBe('Не удалось загрузить уведомления.')
  vi.mocked(getNotificationsPage).mockResolvedValue(page([notification('a', 0)]))
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(await screen.findByRole('link', { name: /usera/ })).toBeTruthy()
})
