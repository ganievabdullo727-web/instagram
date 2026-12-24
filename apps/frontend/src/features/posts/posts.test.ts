import { expect, test, vi } from 'vitest'
import { uploadMedia } from '@/features/media/media.api'
import { api } from '@/lib/api'
import { uploadPost } from './posts.api'

vi.mock('@/features/media/media.api', () => ({ uploadMedia: vi.fn() }))
vi.mock('@/lib/api', () => ({ api: { post: vi.fn() } }))

test('[006-AC4] отказ на втором файле останавливает загрузку до публикации', async () => {
  const files = ['a.jpg', 'b.jpg', 'c.jpg'].map((el) => new File([], el))
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce('FILE_TYPE')
  expect(await uploadPost(files, '')).toBe('FILE_TYPE')
  expect(uploadMedia).toHaveBeenCalledTimes(2)
  expect(api.post).not.toHaveBeenCalled()
})

test('[006-AC2] отправляет один пост с ID файлов в выбранном порядке', async () => {
  const files = [new File([], 'a.jpg'), new File([], 'b.mp4')]
  vi.mocked(uploadMedia)
    .mockResolvedValueOnce({ mediaId: 'a', kind: 'IMAGE' })
    .mockResolvedValueOnce({ mediaId: 'b', kind: 'VIDEO' })
  vi.mocked(api.post).mockResolvedValueOnce({ data: { id: 'post' } })
  expect(await uploadPost(files, 'Описание')).toEqual({ id: 'post' })
  expect(api.post).toHaveBeenCalledTimes(1)
  expect(api.post).toHaveBeenCalledWith('/posts', { mediaIds: ['a', 'b'], caption: 'Описание' })
})
