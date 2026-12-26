// 013 · Медиа. На Vercel диск временный: файлы лежат в закрытом Vercel Blob, а /tmp служит копией.
// Без BLOB_READ_WRITE_TOKEN (локально) файлы остаются на диске, и эти функции ничего не делают.
import { del, get, put } from '@vercel/blob'
import { createReadStream, createWriteStream } from 'node:fs'
import { access, mkdir, rename } from 'node:fs/promises'
import { dirname } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'

export const blobStorage = !!process.env.BLOB_READ_WRITE_TOKEN

export async function keepFile(name: string, path: string) {
  if (!blobStorage) return
  await put(name, createReadStream(path), { access: 'private', addRandomSuffix: false })
}

// Поток файла из Blob или null, если его там нет.
export async function readBlob(name: string) {
  const result = await get(name, { access: 'private' })
  if (result?.statusCode !== 200) return null
  return Readable.fromWeb(result.stream as import('node:stream/web').ReadableStream)
}

export async function fetchFile(name: string, path: string) {
  if (!blobStorage) return false
  try {
    await access(path)
    return true
  } catch {
    const file = await readBlob(name)
    if (!file) return false
    await mkdir(dirname(path), { recursive: true })
    // Сначала во временный файл: параллельный запрос не увидит половину.
    const part = path + '.' + crypto.randomUUID()
    await pipeline(file, createWriteStream(part))
    await rename(part, path)
    return true
  }
}

export async function dropFile(name: string) {
  if (blobStorage) await del(name)
}
