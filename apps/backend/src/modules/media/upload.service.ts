import { randomUUID } from 'node:crypto'
import { mkdir, open, unlink } from 'node:fs/promises'
import type { Readable } from 'node:stream'
import type { ErrorCode, MediaPurpose, UploadedMedia } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { saveAvatar } from './avatar.service.js'
import {
  getPhotoType,
  getRecordInfo,
  maxPhotoSize,
  maxSeconds,
  maxVideoSize,
  maxVoiceSize,
  mediaFolder,
  startsLikeRecord,
} from './media.files.js'
import { blobStorage, dropFile, keepFile } from './media.storage.js'

// POST /api/media?purpose=POST · 013-AC1, 013-AC2, 013-AC3, 013-AC4, 013-AC6
// Пишет файл на диск частями. После предела остаток только дочитывается, чтобы клиент получил
// ответ FILE_TOO_LARGE. При любом отказе или обрыве недописанный файл удаляется.
// Фото подходит для всего, кроме Reel. Видео — для поста, Story и Reel, с пределом длительности.
// Голос — только для сообщения.
export async function saveMedia(
  userId: string,
  purpose: MediaPurpose,
  file: Readable,
): Promise<UploadedMedia | ErrorCode> {
  if (purpose === 'AVATAR') return saveAvatar(userId, file)
  const fileName = randomUUID()
  if (blobStorage) await mkdir(mediaFolder, { recursive: true })
  const output = await open(mediaFolder + fileName, 'wx')
  let start = Buffer.alloc(0)
  let size = 0
  let maxSize = maxPhotoSize
  let saved = false

  try {
    for await (const chunk of file) {
      size += chunk.length
      if (start.length < 12) start = Buffer.concat([start, chunk]).subarray(0, 12)
      if (startsLikeRecord(start)) maxSize = purpose === 'MESSAGE' ? maxVoiceSize : maxVideoSize
      if (size <= maxSize) await output.appendFile(chunk)
    }
    if (size > maxSize) return 'FILE_TOO_LARGE'

    const data = { ownerId: userId, purpose, fileName, size }
    const select = { id: true, kind: true }
    if (startsLikeRecord(start)) {
      const record = await getRecordInfo(mediaFolder + fileName)
      if (record?.kind !== (purpose === 'MESSAGE' ? 'AUDIO' : 'VIDEO')) return 'FILE_TYPE'
      if (record.seconds > maxSeconds[purpose]) return 'FILE_TOO_LONG'

      const duration = Math.round(record.seconds * 1000)
      await keepFile('media/' + fileName, mediaFolder + fileName)
      const media = await prisma.media.create({
        data: { ...data, kind: record.kind, mimeType: record.mimeType, duration },
        select,
      })
      saved = true
      return { mediaId: media.id, kind: media.kind }
    }

    const mimeType = getPhotoType(start)
    if (!mimeType || purpose === 'REEL') return 'FILE_TYPE'
    await keepFile('media/' + fileName, mediaFolder + fileName)
    const media = await prisma.media.create({ data: { ...data, kind: 'IMAGE', mimeType }, select })
    saved = true
    return { mediaId: media.id, kind: media.kind }
  } finally {
    await output.close()
    if (!saved) {
      await unlink(mediaFolder + fileName)
      await dropFile('media/' + fileName)
    }
  }
}
