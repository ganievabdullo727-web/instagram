import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, test, vi } from 'vitest'

const get = vi.fn()
vi.mock('@vercel/blob', () => ({ get, put: vi.fn(), del: vi.fn() }))

test('[013-AC8] на Vercel файл из Blob копируется на диск перед отдачей', async () => {
  vi.stubEnv('BLOB_READ_WRITE_TOKEN', 'test-token')
  const folder = await mkdtemp(join(tmpdir(), 'storage-'))
  try {
    get.mockResolvedValue({ statusCode: 200, stream: new Blob(['photo']).stream() })
    const { fetchFile } = await import('../src/modules/media/media.storage.js')
    const path = join(folder, 'nested', 'file')
    expect(await fetchFile('media/file', path)).toBe(true)
    expect(await readFile(path, 'utf8')).toBe('photo')
    expect(await fetchFile('media/file', path)).toBe(true)
    expect(get).toHaveBeenCalledTimes(1)
    get.mockResolvedValue(null)
    expect(await fetchFile('media/missing', join(folder, 'missing'))).toBe(false)
  } finally {
    vi.unstubAllEnvs()
    await rm(folder, { recursive: true, force: true })
  }
})
