import { beforeEach, expect, test, vi } from 'vitest'

const get = vi.fn()
const del = vi.fn()
vi.mock('@vercel/blob', () => ({ get, put: vi.fn(), del }))
vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'test-token')

beforeEach(() => {
  get.mockReset()
  del.mockReset()
})

test('[013-AC8] файла в Blob нет — NOT_FOUND', async () => {
  get.mockResolvedValue(null)
  const { saveBlob } = await import('../src/modules/media/upload.service.js')
  expect(await saveBlob('user', 'POST', 'incoming/missing')).toBe('NOT_FOUND')
  expect(del).not.toHaveBeenCalled()
})

test('[013-AC8] отклонённый файл всё равно удаляется из incoming', async () => {
  get.mockResolvedValue({ statusCode: 200, stream: new Blob(['не фото']).stream() })
  const { saveBlob } = await import('../src/modules/media/upload.service.js')
  expect(await saveBlob('user', 'POST', 'incoming/file')).toBe('FILE_TYPE')
  expect(del).toHaveBeenCalledWith('incoming/file')
})
