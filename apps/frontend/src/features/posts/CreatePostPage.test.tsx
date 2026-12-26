import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { redirect } from 'next/navigation'
import Page from '@/app/create/page'
import { getCurrentUser } from '@/features/account/account.server'
import { uploadMedia } from '@/features/media/media.api'
import { api } from '@/lib/api'
import CreatePostPage from './CreatePostPage'

vi.mock('next/navigation', () => ({ redirect: vi.fn(), useRouter: () => ({ replace: vi.fn() }) }))
vi.mock('@/features/account/account.server', () => ({ getCurrentUser: vi.fn() }))
vi.mock('@/features/media/media.api', () => ({
  uploadMedia: vi.fn(),
  getMediaUrl: (id: string) => '/api/media/' + id,
}))
vi.mock('@/lib/api', () => ({ api: { post: vi.fn() } }))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('[006-AC1] страница проверяет сеанс до показа формы гостю', async () => {
  vi.mocked(getCurrentUser).mockResolvedValueOnce(null)
  await Page()
  expect(getCurrentUser).toHaveBeenCalledTimes(1)
  expect(redirect).toHaveBeenCalledWith('/login')
})

test('[006-AC1][014-AC4] заголовок формы сохраняет текст образца и имя страницы', () => {
  render(<CreatePostPage />)
  const title = screen.getByRole('heading', { level: 1, name: 'Создать публикацию' })
  expect(title.textContent).toBe('Создание публикации')
})

test('[006-AC4] отказ на втором файле останавливает загрузку до публикации', async () => {
  const files = ['a.jpg', 'b.jpg', 'c.jpg'].map(
    (el) => new File(['image'], el, { type: 'image/jpeg' }),
  )
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'old', kind: 'IMAGE' })
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce('FILE_TYPE')
    .mockResolvedValueOnce({ mediaId: 'c', kind: 'IMAGE' })
  render(<CreatePostPage />)
  const input = screen.getByLabelText('Выбрать файлы')
  fireEvent.change(input, { target: { files: [files[0]] } })
  await screen.findByRole('button', { name: 'Далее' })

  fireEvent.change(input, { target: { files } })
  expect((await screen.findByRole('alert')).textContent).toContain('b.jpg')
  expect(screen.queryByRole('button', { name: 'Далее' })).toBeNull()
  expect(uploadMedia).toHaveBeenCalledTimes(3)
  expect(api.post).not.toHaveBeenCalled()

  fireEvent.change(input, { target: { files: [files[2]] } })
  fireEvent.click(await screen.findByRole('button', { name: 'Далее' }))
  vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 'post' } })
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  await waitFor(() =>
    expect(api.post).toHaveBeenCalledWith('/posts', { mediaIds: ['c'], caption: '' }),
  )
})

test('[006-AC2] отправляет один пост с ID файлов в выбранном порядке', async () => {
  const files = [
    new File(['image'], 'a.jpg', { type: 'image/jpeg' }),
    new File(['video'], 'b.mp4', { type: 'video/mp4' }),
  ]
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce({ mediaId: 'b', kind: 'VIDEO' })
  vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 'post' } })
  render(<CreatePostPage />)
  fireEvent.change(screen.getByLabelText('Выбрать файлы'), { target: { files } })
  await screen.findByRole('group', { name: 'Файлы публикации' })
  expect(screen.getByRole('img').getAttribute('src')).toBe('/api/media/a')
  expect(screen.queryByLabelText('Предпросмотр публикации')).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Следующий файл' }))
  expect(screen.getByLabelText('Предпросмотр публикации').getAttribute('src')).toBe('/api/media/b')
  fireEvent.click(await screen.findByRole('button', { name: 'Далее' }))
  expect(screen.getByRole('button', { name: 'Файл 2 из 2', current: true })).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Предыдущий файл' }))
  expect(screen.queryByLabelText('Предпросмотр публикации')).toBeNull()
  fireEvent.change(screen.getByRole('textbox', { name: 'Описание' }), {
    target: { value: 'Описание' },
  })
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  await waitFor(() => expect(api.post).toHaveBeenCalledTimes(1))
  expect(api.post).toHaveBeenCalledWith('/posts', { mediaIds: ['a', 'b'], caption: 'Описание' })
})

test('[006-AC4] после замены карусели с ошибкой нельзя отправить старый набор', async () => {
  const files = ['a.png', 'b.png'].map((el) => new File(['image'], el, { type: 'image/png' }))
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce({ mediaId: 'b', kind: 'IMAGE' })
    .mockResolvedValueOnce('FILE_TYPE')
  render(<CreatePostPage />)
  fireEvent.change(screen.getByLabelText('Выбрать файлы'), { target: { files } })
  await screen.findByRole('group', { name: 'Файлы публикации' })
  fireEvent.change(screen.getByLabelText('Выбрать файлы'), { target: { files } })
  expect((await screen.findByRole('alert')).textContent).toContain('a.png')
  expect(screen.queryByRole('group', { name: 'Файлы публикации' })).toBeNull()
  expect(screen.queryByRole('button', { name: 'Далее' })).toBeNull()
  expect(api.post).not.toHaveBeenCalled()
})

test('[006-AC13] отмена выхода сохраняет файлы и описание без повторной загрузки', async () => {
  const file = new File(['image'], 'photo.png', { type: 'image/png' })
  vi.mocked(uploadMedia).mockResolvedValueOnce({ mediaId: 'photo', kind: 'IMAGE' })
  render(<CreatePostPage />)
  fireEvent.change(screen.getByLabelText('Выбрать файлы'), { target: { files: [file] } })
  fireEvent.click(await screen.findByRole('button', { name: 'Далее' }))
  const caption = screen.getByRole('textbox', { name: 'Описание' })
  fireEvent.change(caption, { target: { value: 'Черновик' } })
  fireEvent.click(screen.getByRole('button', { name: 'Закрыть' }))
  await screen.findByRole('alertdialog')
  fireEvent.click(screen.getByRole('button', { name: 'Отмена' }))
  expect(await screen.findByDisplayValue('Черновик')).toBeTruthy()
  expect(screen.getByText('photo.png')).toBeTruthy()
  expect(uploadMedia).toHaveBeenCalledTimes(1)
  expect(api.post).not.toHaveBeenCalled()
})
