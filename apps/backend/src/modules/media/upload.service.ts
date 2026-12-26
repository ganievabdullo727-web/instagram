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
import { blobStorage, dropFile, keepFile, readBlob } from './media.storage.js'

// POST /api/media?purpose=POST · 013-AC1, 013-AC2, 013-AC3, 013-AC4, 013-AC6
// Файлро қисм-қисм ба диск менависад. Аз ҳад гузарад, боқиашро танҳо мехонад, то браузер
// FILE_TOO_LARGE гирад. Хато ё қатъ шавад, файли нимкора нест мешавад.
// Сурат барои ҳама ҷо, ғайр аз Reel. Видео барои пост, Story ва Reel, бо ҳадди вақт.
// Овоз танҳо барои паём.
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

// POST /api/media/complete
// Файлро браузер ба Blob мондааст. Месанҷем, нигоҳ медорем ва нусхаи муваққатиро нест мекунем.
export async function saveBlob(
  userId: string,
  purpose: MediaPurpose,
  pathname: string,
): Promise<UploadedMedia | ErrorCode> {
  const file = await readBlob(pathname)
  if (!file) return 'NOT_FOUND'

  try {
    return await saveMedia(userId, purpose, file)
  } finally {
    await dropFile(pathname)
  }
}
