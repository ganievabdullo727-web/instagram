import { removeFollower } from '@/features/access/access.api'
import { getCurrentUser } from '@/features/account/account.server'
import { cleanup, render, screen, fireEvent } from '@testing-library/react'
import { afterEach, test, expect, vi } from 'vitest'
import type { Profile } from '@instagram/shared'
import {
  getProfile,
  getFollowers,
  getFollowing,
  getProfilePosts,
  getProfileReels,
} from './profile.server'
import ProfileScreen from './ProfileScreen'

vi.mock('@/features/account/account.server', () => ({
  getCurrentUser: vi.fn(async () => ({ id: 'viewer' })),
}))
vi.mock('@/features/access/access.api')
vi.mock('./profile.server')
vi.mock('next/navigation', () => ({
  redirect: (path: string) => {
    throw new Error(path)
  },
  useRouter: () => ({ replace: vi.fn(), push: vi.fn(), refresh: vi.fn() }),
}))
afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

const profile: Profile = {
  id: '1',
  username: 'demo',
  fullName: 'Демо',
  avatarId: null,
  bio: 'Биография',
  website: null,
  isPrivate: true,
  isOwner: false,
  canSeeContent: false,
  followState: 'PENDING',
  followsMe: false,
  blocked: false,
  closeFriend: false,
  postCount: 3,
  followerCount: 5,
  followingCount: 7,
}

test('[002-AC4] [002-AC5] прямой переход к подписчикам до одобрения оставляет только карточку', async () => {
  vi.mocked(getProfile).mockResolvedValue(profile)
  render(await ProfileScreen({ username: 'demo', list: 'followers' }))
  expect(screen.getByRole('heading', { name: 'demo' })).toBeTruthy()
  for (const text of ['Биография', 'Демо', '3', '5', '7', 'Это закрытый профиль'])
    expect(screen.getByText(text)).toBeTruthy()
  expect(screen.getAllByRole('link')).toHaveLength(1)
  expect(screen.getByRole('link', { name: 'Вернуться к профилю' }).getAttribute('href')).toBe(
    '/profile/demo',
  )
  expect(screen.queryByRole('tab')).toBeNull()
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(getFollowers).not.toHaveBeenCalled()
  expect(getFollowing).not.toHaveBeenCalled()
  expect(getProfilePosts).not.toHaveBeenCalled()
  expect(getProfileReels).not.toHaveBeenCalled()
})
test('[002-AC6] владелец может открыть пустой список подписчиков', async () => {
  vi.mocked(getProfile).mockResolvedValue({ ...profile, isOwner: true, canSeeContent: true })
  vi.mocked(getFollowers).mockResolvedValue({ items: [], nextCursor: null })
  render(await ProfileScreen({ username: 'demo', list: 'followers' }))
  expect(screen.getByRole('dialog', { name: 'Подписчики demo' })).toBeTruthy()
  expect(screen.getByText('Пока нет подписчиков.')).toBeTruthy()
})
test('[002-AC7] после одобрения доступны подписки без действий владельца', async () => {
  vi.mocked(getProfile).mockResolvedValue({
    ...profile,
    followState: 'ACCEPTED',
    canSeeContent: true,
  })
  vi.mocked(getFollowing).mockResolvedValue({
    items: [{ id: '2', username: 'other', fullName: 'Друг', avatarId: null }],
    nextCursor: null,
  })
  render(await ProfileScreen({ username: 'demo', list: 'following' }))
  expect(screen.getByRole('link', { name: /other/ }).getAttribute('href')).toBe('/profile/other')
  expect(screen.queryByText('Посмотреть архив')).toBeNull()
})
test('[002-AC8] вкладка Reels запрашивает только ролики и открывает ролик по ID', async () => {
  vi.mocked(getProfile).mockResolvedValue({ ...profile, isPrivate: false, canSeeContent: true })
  vi.mocked(getProfileReels).mockResolvedValue({
    items: [
      {
        id: 'abc',
        mediaId: 'cover',
        mediaKind: 'VIDEO',
        mediaCount: 1,
        createdAt: '2026-01-01',
        type: 'REEL',
      },
    ],
    nextCursor: null,
  })
  render(await ProfileScreen({ username: 'demo', tab: 'reels' }))
  expect(screen.getByRole('tab', { name: 'Reels', selected: true })).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Reel' }).getAttribute('href')).toBe('/reels/abc')
  expect(getProfilePosts).not.toHaveBeenCalled()
  expect(screen.getByRole('link', { name: /подписчики/ }).getAttribute('href')).toBe(
    '/profile/demo/followers?tab=reels',
  )
})
test('[002-AC9] недоступный буфер обмена не приводит к сообщению об успехе', async () => {
  vi.mocked(getProfile).mockResolvedValue(profile)
  render(await ProfileScreen({ username: 'demo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Скопировать ссылку на профиль' }))
  expect((await screen.findByRole('alert')).textContent).toBe('Не удалось скопировать ссылку.')
})

test('[002-AC4] гость направлен на вход до получения профиля', async () => {
  vi.mocked(getCurrentUser).mockResolvedValueOnce(null)
  await expect(ProfileScreen({ username: 'demo' })).rejects.toThrow('/login')
  expect(getProfile).not.toHaveBeenCalled()
})

test('[002-AC6][002-AC9] владелец открывает сохранённое, ссылка содержит только адрес профиля', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  try {
    vi.mocked(getProfile).mockResolvedValue({ ...profile, isOwner: true, canSeeContent: true })
    vi.mocked(getProfilePosts).mockResolvedValue({ items: [], nextCursor: null })
    render(await ProfileScreen({ username: 'demo' }))
    fireEvent.click(screen.getByRole('button', { name: 'Скопировать ссылку на профиль' }))
    expect(writeText).toHaveBeenCalledWith(window.location.origin + '/profile/demo')
    expect(screen.getByRole('link', { name: 'Сохранённое' }).getAttribute('href')).toBe('/saved')
  } finally {
    vi.unstubAllGlobals()
  }
})

test('[003-AC15] встречная подписка доступна для односторонней связи', async () => {
  vi.mocked(getProfile).mockResolvedValue({ ...profile, followState: 'NONE', followsMe: true })
  render(await ProfileScreen({ username: 'demo' }))
  expect(screen.getByRole('button', { name: 'Подписаться в ответ' })).toBeTruthy()
})

test('[003-AC13] заявитель может передумать до отмены', async () => {
  vi.mocked(getProfile).mockResolvedValue(profile)
  render(await ProfileScreen({ username: 'demo' }))
  fireEvent.click(screen.getByRole('button', { name: 'Запрос отправлен' }))
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  expect(screen.getByRole('button', { name: 'Запрос отправлен' })).toBeTruthy()
})

test('[003-AC14] владелец удаляет подписчика после подтверждения', async () => {
  vi.mocked(getProfile).mockResolvedValue({ ...profile, isOwner: true, canSeeContent: true })
  vi.mocked(getFollowers).mockResolvedValue({
    items: [{ id: '2', username: 'reader', fullName: 'Друг', avatarId: null }],
    nextCursor: null,
  })
  render(await ProfileScreen({ username: 'demo', list: 'followers' }))
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect(await screen.findByText('Пока нет подписчиков.')).toBeTruthy()
  expect(removeFollower).toHaveBeenCalledWith('2')
})
