import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FilePathSource, Input, MP4, QTFF, WEBM } from 'mediabunny'
import { blobStorage } from './media.storage.js'

// Закрытая папка вне сайта: apps/backend/uploads. Файлы отдаёт только getMediaFile.
// MEDIA_STORAGE_DIR задаёт другую готовую папку, например отдельную для теста.
export const mediaFolder =
  resolve(
    process.env.MEDIA_STORAGE_DIR ||
      (blobStorage
        ? join(tmpdir(), 'uploads')
        : fileURLToPath(new URL('../../../uploads/', import.meta.url))),
  ) + sep

// Пределы из ТЗ, R-041. На самой границе файл допустим. 1 МБ — 1 000 000 байт.
export const maxPhotoSize = 10_000_000
export const maxVideoSize = 50_000_000
export const maxVoiceSize = 5_000_000
export const maxSeconds = { STORY: 60, REEL: 90, POST: 180, MESSAGE: 60 }

// Формат по первым байтам файла. Имени и заголовку запроса не верим.
export function getPhotoType(start: Buffer) {
  if (start.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (start.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  const isWebp =
    start.subarray(0, 4).toString('latin1') === 'RIFF' &&
    start.subarray(8, 12).toString('latin1') === 'WEBP'
  if (isWebp) return 'image/webp'
  return null
}

// Похож ли файл на запись: MP4, MOV или WebM с видео или голосом. Нужно до конца загрузки, чтобы выбрать предел размера.
export function startsLikeRecord(start: Buffer) {
  return (
    start.subarray(4, 8).toString('latin1') === 'ftyp' ||
    start.subarray(0, 4).toString('hex') === '1a45dfa3'
  )
}

// Длительность считается по самим кадрам: в заголовке файла её легко подделать.
// Файл без видео и звука или с повреждённым содержимым даёт null.
export async function getRecordInfo(path: string) {
  const input = new Input({ formats: [MP4, QTFF, WEBM], source: new FilePathSource(path) })
  try {
    const video = await input.getPrimaryVideoTrack()
    if (!video && !(await input.getPrimaryAudioTrack())) return null
    const mimeType = (await input.getMimeType()).split(';')[0]
    const kind = video ? ('VIDEO' as const) : ('AUDIO' as const)
    return { kind, mimeType, seconds: await input.computeDuration() }
  } catch {
    return null
  } finally {
    input.dispose()
  }
}

export function avatarStoragePath() {
  return resolve(
    process.env.AVATAR_STORAGE_DIR ||
      (blobStorage
        ? join(tmpdir(), 'avatars')
        : fileURLToPath(new URL('../../../.media/avatars/', import.meta.url))),
  )
}
