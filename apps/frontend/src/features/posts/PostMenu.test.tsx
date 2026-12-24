import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Post } from '@instagram/shared'
import PostMenu from './PostMenu'
import PostCard from './PostCard'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))

vi.mock('./DialogEditCaption', () => ({ default: () => null }))

afterEach(cleanup)

const post: Post = {
  id: 'post',
  author: { id: 'owner', username: 'demo', fullName: 'Автор', avatarId: null },
  caption: '',
  createdAt: '2026-01-01T10:00:00.000Z',
  media: [{ mediaId: 'photo', kind: 'IMAGE' }],
  liked: false,
  saved: false,
  likeCount: 1,
  commentCount: 2,
  commentsDisabled: false,
  hideLikes: false,
  archived: false,
}

test('[006-AC2] в карусели есть все файлы в порядке публикации', () => {
  render(
    <PostCard
      post={{ ...post, media: [...post.media, { mediaId: 'second', kind: 'IMAGE' }] }}
      single
    />,
  )
  const images = screen.getAllByRole('img')
  expect(images.map((el) => el.getAttribute('src'))).toEqual([
    '/api/media/photo',
    '/api/media/second',
  ])
  expect(screen.getByRole('button', { name: 'Следующий файл' })).toBeTruthy()
})

test('[006-AC6] при ошибке меню автора остаётся открытым для повторной попытки', async () => {
  const save = vi.fn().mockResolvedValueOnce('SERVER_ERROR').mockResolvedValueOnce(undefined)
  render(<PostMenu post={post} onSave={save} />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(screen.getByRole('button', { name: 'Выключить комментарии' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect(save).toHaveBeenCalledWith({ commentsDisabled: true })
  fireEvent.click(screen.getByRole('button', { name: 'Выключить комментарии' }))
  await screen.findAllByRole('button', { name: 'Меню публикации' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(save).toHaveBeenCalledTimes(2)
})
