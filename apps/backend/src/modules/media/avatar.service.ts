import { randomUUID } from 'node:crypto'
import { mkdir, unlink, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Readable } from 'node:stream'
import type { ErrorCode, UploadedMedia } from '@instagram/shared'
import sharp from 'sharp'
import { prisma } from '../../lib/prisma.js'
import { avatarStoragePath, maxPhotoSize } from './media.files.js'
import { dropFile, keepFile } from './media.storage.js'

const avatarFormats = ['jpeg', 'png', 'webp']
export const avatarMimeType = 'image/webp'

async function readAvatar(file: Readable): Promise<Buffer | 'FILE_TOO_LARGE'> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const data of file.iterator({ destroyOnReturn: false })) {
    const chunk = Buffer.isBuffer(data) ? data : Buffer.from(data)
    total += chunk.length
    if (total > maxPhotoSize) {
      file.resume()
      return 'FILE_TOO_LARGE'
    }
    chunks.push(chunk)
  }
  return Buffer.concat(chunks, total)
}

// Аватарро ба webp 512×512 мегардонем.
export async function saveAvatar(
  userId: string,
  file: Readable,
): Promise<UploadedMedia | ErrorCode> {
  const input = await readAvatar(file)
  if (typeof input === 'string') return input

  let image: Buffer
  try {
    const source = sharp(input, { limitInputPixels: 40_000_000 })
    const { format } = await source.metadata()
    if (!format || !avatarFormats.includes(format)) return 'FILE_TYPE'
    image = await source
      .autoOrient()
      .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer()
  } catch {
    return 'FILE_TYPE'
  }

  const directory = avatarStoragePath()
  const fileName = randomUUID() + '.webp'
  const path = resolve(directory, fileName)
  await mkdir(directory, { recursive: true, mode: 0o700 })
  await writeFile(path, image, { flag: 'wx', mode: 0o600 })
  try {
    await keepFile('avatars/' + fileName, path)
    const media = await prisma.media.create({
      data: {
        ownerId: userId,
        purpose: 'AVATAR',
        kind: 'IMAGE',
        fileName,
        mimeType: avatarMimeType,
        size: image.length,
      },
      select: { id: true },
    })
    return { mediaId: media.id, kind: 'IMAGE' }
  } catch (error) {
    await unlink(path)
    await dropFile('avatars/' + fileName)
    throw error
  }
}
