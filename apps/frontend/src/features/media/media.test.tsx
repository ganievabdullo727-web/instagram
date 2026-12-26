import React from 'react'
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { uploadMedia } from './media.api'
import MediaPicker from './MediaPicker'
import MediaView from './MediaView'

vi.mock('./media.api', () => ({
  uploadMedia: vi.fn(),
  getMediaUrl: (id: string) => '/api/media/' + id,
}))

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('[013-AC5] карусель передаётся целиком и сохраняет порядок', async () => {
  const onChange = vi.fn()
  const first = new File(['a'], 'first.png', { type: 'image/png' })
  const second = new File(['b'], 'second.mp4', { type: 'video/mp4' })
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce({ mediaId: 'b', kind: 'VIDEO' })
  render(<MediaPicker purpose="POST" onChange={onChange} />)
  fireEvent.change(screen.getByLabelText('Выбрать файлы'), { target: { files: [first, second] } })
  await waitFor(() =>
    expect(onChange).toHaveBeenLastCalledWith([
      { mediaId: 'a', kind: 'IMAGE' },
      { mediaId: 'b', kind: 'VIDEO' },
    ]),
  )
  expect(uploadMedia).toHaveBeenNthCalledWith(1, first, 'POST')
  expect(uploadMedia).toHaveBeenNthCalledWith(2, second, 'POST')
})

test('[013-AC7] при отказе одного файла родитель не получает неполную карусель', async () => {
  const onChange = vi.fn()
  const file = new File(['a'], 'test.png', { type: 'image/png' })
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce('FILE_TOO_LARGE')
  render(<MediaPicker purpose="POST" onChange={onChange} />)
  fireEvent.change(screen.getByLabelText('Выбрать файлы'), { target: { files: [file, file] } })
  expect((await screen.findByRole('alert')).textContent).toContain('Файл слишком большой.')
  expect(onChange.mock.calls).toEqual([[[]]])
})

test('[013-AC6] неподходящий файл из области перетаскивания не отправляется', async () => {
  render(<MediaPicker purpose="REEL" onChange={vi.fn()} />)
  const file = new File(['a'], 'photo.png', { type: 'image/png' })
  fireEvent.drop(screen.getByRole('group', { name: 'Загрузка медиа' }), {
    dataTransfer: { files: [file] },
  })
  expect((await screen.findByRole('alert')).textContent).toContain('Этот файл не поддерживается.')
  expect(uploadMedia).not.toHaveBeenCalled()
})

test('[013-AC8] фото берётся по адресу медиа, отказ показывается и сбрасывается для нового ID', async () => {
  const { rerender } = render(<MediaView mediaId="a" kind="IMAGE" alt="Фото профиля" />)
  const image = screen.getByRole('img', { name: 'Фото профиля' })
  expect(image.getAttribute('src')).toBe('/api/media/a')
  expect(screen.getByRole('status').textContent).toBe('Загрузка файла…')
  fireEvent.load(image)
  expect(screen.queryByRole('status')).toBeNull()
  fireEvent.error(image)
  expect((await screen.findByRole('status')).textContent).toBe('Файл недоступен.')
  rerender(<MediaView mediaId="b" kind="IMAGE" alt="Другое фото" />)
  expect(screen.getByRole('img', { name: 'Другое фото' }).getAttribute('src')).toBe('/api/media/b')
})

test('[013-AC8] видео и голосовое сообщение используют встроенные элементы управления', () => {
  const { rerender } = render(<MediaView mediaId="video" kind="VIDEO" alt="Видео" />)
  const video = screen.getByLabelText('Видео')
  expect(video.tagName).toBe('VIDEO')
  expect(video.hasAttribute('controls')).toBe(true)
  expect(video.hasAttribute('autoplay')).toBe(false)

  rerender(<MediaView mediaId="voice" kind="AUDIO" alt="Голосовое сообщение" />)
  const audio = screen.getByLabelText('Голосовое сообщение')
  expect(audio.tagName).toBe('AUDIO')
  expect(audio.getAttribute('src')).toBe('/api/media/voice')
  expect(audio.hasAttribute('controls')).toBe(true)
})

test.each([
  ['VIDEO', HTMLMediaElement.prototype, 'readyState', 1, 0],
  ['IMAGE', HTMLImageElement.prototype, 'naturalWidth', 10, 0],
  ['IMAGE', HTMLImageElement.prototype, 'naturalWidth', 0, 1],
] as const)(
  '[013-AC8] %s, загруженный до запуска страницы, не остаётся с надписью загрузки',
  (kind, prototype, name, value, errors) => {
    const complete = vi.spyOn(HTMLImageElement.prototype, 'complete', 'get').mockReturnValue(true)
    const state = vi.spyOn(prototype as never, name as never, 'get' as never)
    state.mockReturnValue(value as never)
    render(<MediaView mediaId="ready" kind={kind} alt="Файл" />)
    expect(screen.queryByText('Загрузка файла…')).toBeNull()
    expect(screen.queryAllByText('Файл недоступен.')).toHaveLength(errors)
    complete.mockRestore()
    state.mockRestore()
  },
)
