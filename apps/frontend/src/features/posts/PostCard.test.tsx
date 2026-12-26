import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Post } from '@instagram/shared'
import FeedList from '@/features/feed/FeedList'
import { getPostArchivePage, getPostDetails, updatePost } from './posts.api'
import { errorMessages } from '@/lib/error-messages'
import PostArchive from './PostArchive'
import PostCard from './PostCard'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('./posts.api', () => ({
  updatePost: vi.fn(),
  getPostDetails: vi.fn(),
  getPostArchivePage: vi.fn(),
}))

const post: Post = {
  id: 'p',
  author: { id: 'owner', username: 'author', fullName: 'Автор', avatarId: null },
  createdAt: '2026-01-01T00:00:00Z',
  media: [{ mediaId: 'photo', kind: 'IMAGE' }],
  caption: 'Первый текст',
  liked: false,
  likeCount: 0,
  saved: false,
  commentCount: 0,
  hideLikes: false,
  commentsDisabled: false,
  archived: false,
}
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('[006-AC6] новая настройка автора закрывает счётчик уже открытой карточки', () => {
  const { rerender } = render(<PostCard post={post} single />)
  const likes = { name: 'Отметки «Нравится»' }
  expect(screen.getByRole('button', likes)).toBeTruthy()
  rerender(<PostCard post={{ ...post, likeCount: null }} single />)
  expect(screen.queryByRole('button', likes)).toBeNull()
  rerender(<PostCard post={{ ...post, likeCount: 8 }} single />)
  expect(screen.getByRole('button', likes).textContent).toBe('8')
})

test('[006-AC9][006-AC10] архив не оставляет обложку после восстановления', async () => {
  const item = {
    id: post.id,
    type: 'POST' as const,
    mediaId: 'photo',
    mediaKind: 'IMAGE' as const,
    mediaCount: 1,
    createdAt: post.createdAt,
  }
  vi.mocked(getPostArchivePage).mockResolvedValueOnce({ items: [item], nextCursor: null })
  const { rerender } = render(<PostArchive initialPage={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(await screen.findByRole('link', { name: 'Публикация' })).toBeTruthy()
  rerender(<PostArchive initialPage={{ items: [], nextCursor: null }} />)
  expect(screen.queryByRole('link', { name: 'Публикация' })).toBeNull()
  expect(screen.getByText('В архиве пока нет публикаций.')).toBeTruthy()
  rerender(<PostArchive initialPage={null} />)
  expect(screen.queryByRole('link', { name: 'Публикация' })).toBeNull()
  expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
})

test('[006-AC5] карточка в ленте показывает новую подпись сразу после сохранения', async () => {
  vi.mocked(updatePost).mockResolvedValue(undefined)
  const { rerender } = render(<PostCard post={post} single={false} isOwner />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(await screen.findByRole('button', { name: 'Редактировать' }))
  fireEvent.change(await screen.findByRole('textbox'), { target: { value: 'Новый текст' } })
  fireEvent.click(screen.getByRole('button', { name: 'Готово' }))
  await waitFor(() => expect(updatePost).toHaveBeenCalledWith(post.id, { caption: 'Новый текст' }))
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(screen.getByText('Новый текст')).toBeTruthy()

  rerender(<PostCard post={{ ...post, caption: 'Из другой вкладки' }} single={false} isOwner />)
  expect(screen.queryByText('Новый текст')).toBeNull()
  expect(screen.getByText('Из другой вкладки')).toBeTruthy()
})

test('[006-AC6][007-AC10] при включении обсуждения восстанавливается число комментариев', () => {
  const { rerender } = render(
    <PostCard post={{ ...post, commentsDisabled: true }} single isOwner />,
  )
  expect(screen.queryByRole('link', { name: 'Комментарии' })).toBeNull()
  rerender(<PostCard post={{ ...post, commentCount: 4 }} single isOwner />)
  expect(screen.getByRole('link', { name: 'Комментарии' }).textContent).toBe('4')
})

test('[006-AC6][007-AC10] включение в меню ленты получает сохранённый счётчик', async () => {
  vi.mocked(updatePost).mockResolvedValue(undefined)
  vi.mocked(getPostDetails).mockResolvedValue({ ...post, commentCount: 4 })
  render(
    <FeedList
      userId="owner"
      initialPage={{ items: [{ ...post, commentsDisabled: true }], nextCursor: null }}
    />,
  )
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(await screen.findByRole('button', { name: 'Включить комментарии' }))
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Комментарии' }).textContent).toBe('4'),
  )
  expect(getPostDetails).toHaveBeenCalledWith(post.id)
})

test('[006-AC6][007-AC10] после обновления новая настройка и число комментариев приходят с сервера', async () => {
  vi.mocked(updatePost).mockResolvedValue(undefined)
  vi.mocked(getPostDetails).mockResolvedValue({ ...post, commentCount: 4 })
  const { rerender } = render(
    <PostCard post={{ ...post, commentsDisabled: true }} single isOwner />,
  )
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(await screen.findByRole('button', { name: 'Включить комментарии' }))
  await waitFor(() =>
    expect(screen.getByRole('link', { name: 'Комментарии' }).textContent).toBe('4'),
  )

  rerender(<PostCard post={{ ...post, commentCount: 6 }} single isOwner />)
  expect(screen.getByRole('link', { name: 'Комментарии' }).textContent).toBe('6')
  rerender(<PostCard post={{ ...post, commentsDisabled: true }} single isOwner />)
  expect(screen.queryByRole('link', { name: 'Комментарии' })).toBeNull()
})
