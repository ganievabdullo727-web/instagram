import { createReadStream, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { Readable } from 'node:stream'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { mediaFolder } from '../media/media.files.js'
import { saveMedia } from '../media/upload.service.js'

// Те же файлы, что в тестах 013 и 007. Тип и длительность проверяет 013.
const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)
const video = new URL('../../../../../e2e/007-video.mp4', import.meta.url)

// Файли намунавӣ. Бори дуюм ҳамон файлро мегирад, нав намесозад.
export async function seedMedia(id: string, ownerId: string, purpose: 'POST' | 'STORY' | 'REEL') {
  const existing = await prisma.media.findUnique({
    where: { id },
    select: { ownerId: true, purpose: true, fileName: true },
  })
  if (existing) {
    if (existing.ownerId !== ownerId || existing.purpose !== purpose)
      throw new Error('Медиа занято')
    const name = z.uuid().parse(existing.fileName)
    const path = mediaFolder + name
    if (!existsSync(path)) {
      const bytes = purpose === 'REEL' ? readFileSync(video) : png
      writeFileSync(path, bytes, { flag: 'wx' })
    }
    return id
  }

  const file = purpose === 'REEL' ? createReadStream(video) : Readable.from([png])
  const result = await saveMedia(ownerId, purpose, file)
  if (typeof result === 'string') throw new Error(result)
  // 013 выдаёт случайный ID. Закрепляем ключ набора до первой привязки.
  await prisma.media.update({ where: { id: result.mediaId }, data: { id } })
  return id
}
