import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Reel, Story } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import CreateStoryReel from './CreateStoryReel'
import ReelCard from './ReelCard'
import ReelList from './ReelList'
import StoryArchive from './StoryArchive'
import StoryViewers from './StoryViewers'
import { getReelsPage, getStoryArchivePage, getStoryViewersPage } from './stories-reels.api'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('./stories-reels.api', () => ({
  getReelsPage: vi.fn(),
  getStoryArchivePage: vi.fn(),
  getStoryViewersPage: vi.fn(),
}))

const author = { id: 'author', username: 'author', fullName: 'Автор', avatarId: null }
const createdAt = '2026-01-01T00:00:00Z'

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

for (const purpose of ['STORY', 'REEL'] as const) {
  test('[009-AC1][014-AC4] имя страницы и видимый заголовок ' + purpose, () => {
    const isStory = purpose === 'STORY'
    const name = isStory ? 'Создать историю' : 'Создать Reel'
    render(<CreateStoryReel purpose={purpose} />)
    const title = screen.getByRole('heading', { level: 1, name })
    expect(title.textContent).toBe(isStory ? 'Создание истории' : 'Создание Reel')
  })
}

test('[009-AC2][009-AC5] обновление списка убирает недоступный Reel', async () => {
  // Автовоспроизведение ReelCard следит за видимостью, в jsdom такого API нет.
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(function () {
      return { observe: vi.fn(), disconnect: vi.fn() }
    }),
  )
  const reel: Reel = {
    id: 'reel',
    author,
    createdAt,
    mediaId: 'video',
    caption: 'Ролик',
    liked: false,
    saved: false,
    likeCount: 0,
    commentCount: 0,
  }
  const page = { items: [reel], nextCursor: null }
  vi.mocked(getReelsPage).mockResolvedValueOnce(page)
  const { rerender } = render(<ReelList userId="viewer" initialPage={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(await screen.findByRole('article')).toBeTruthy()
  rerender(<ReelList userId="viewer" initialPage={{ items: [], nextCursor: null }} />)
  expect(screen.queryByRole('article')).toBeNull()
  expect(screen.getByText('Пока нет Reels.')).toBeTruthy()
  rerender(<ReelList userId="viewer" initialPage={null} />)
  expect(screen.queryByRole('article')).toBeNull()
  expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
})

test('[009-AC8] Reel с готовыми метаданными не остаётся с надписью загрузки', () => {
  vi.stubGlobal(
    'IntersectionObserver',
    vi.fn(function () {
      return { observe: vi.fn(), disconnect: vi.fn() }
    }),
  )
  const reel = {
    id: 'r',
    author,
    createdAt,
    mediaId: 'video',
    caption: '',
    likeCount: 0,
    commentCount: 0,
  }
  const state = vi.spyOn(HTMLMediaElement.prototype, 'readyState', 'get').mockReturnValue(1)
  render(<ReelCard reel={{ ...reel, liked: false, saved: false }} isOwner={false} />)
  expect(screen.queryByText('Загрузка файла…')).toBeNull()
  state.mockRestore()
})

test('[009-AC5][009-AC7] удалённая история исчезает из обновлённого архива', async () => {
  const story: Story = {
    id: 'story',
    author,
    createdAt,
    mediaId: 'photo',
    mediaKind: 'IMAGE',
    liked: false,
    seen: false,
    closeOnly: false,
  }
  const page = { items: [story], nextCursor: null }
  vi.mocked(getStoryArchivePage).mockResolvedValueOnce(page)
  const { rerender } = render(<StoryArchive initialPage={null} />)
  const button = { name: 'Открыть историю' }
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(await screen.findByRole('button', button)).toBeTruthy()
  rerender(<StoryArchive initialPage={{ items: [], nextCursor: null }} />)
  expect(screen.queryByRole('button', button)).toBeNull()
  expect(screen.getByText('В архиве пока нет историй.')).toBeTruthy()
  rerender(<StoryArchive initialPage={null} />)
  expect(screen.queryByRole('button', button)).toBeNull()
  expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
})

test('[009-AC14] повтор после ошибки не дублирует зрителей на границе страниц', async () => {
  const viewer = { ...author, id: 'one', username: 'one' }
  const other = { ...author, id: 'two', username: 'two' }
  vi.mocked(getStoryViewersPage)
    .mockResolvedValueOnce({ items: [viewer], nextCursor: 'cursor' })
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ items: [viewer, other], nextCursor: null })
  render(<StoryViewers storyId="story" />)
  fireEvent.click(screen.getByRole('button', { name: 'Кто посмотрел' }))
  fireEvent.click(await screen.findByRole('button', { name: 'Показать ещё' }))
  expect((await screen.findByRole('alert')).textContent).toBe(errorMessages.SERVER_ERROR)
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  await screen.findByText(other.username)
  expect(screen.getAllByRole('link')).toHaveLength(2)
  expect(screen.queryByRole('alert')).toBeNull()
})
