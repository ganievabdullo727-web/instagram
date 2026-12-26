// 013 · Файлҳо. Дар Vercel диск муваққатӣ аст: файлҳо дар Vercel Blob, дар /tmp танҳо нусха.
// Бе BLOB_READ_WRITE_TOKEN (дар компютер) файл дар диск мемонад, ин функсияҳо кор намекунанд.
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

// Файл аз Blob, набошад — null.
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
    // Аввал ба файли муваққатӣ: дархости дигар нимаи файлро намебинад.
    const part = path + '.' + crypto.randomUUID()
    await pipeline(file, createWriteStream(part))
    await rename(part, path)
    return true
  }
}

export async function dropFile(name: string) {
  if (blobStorage) await del(name)
}
