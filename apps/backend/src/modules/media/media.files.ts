import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { FilePathSource, Input, MP4, QTFF, WEBM } from 'mediabunny'
import { blobStorage } from './media.storage.js'

// Папкаи пӯшида: apps/backend/uploads. Файлро танҳо getMediaFile медиҳад.
// MEDIA_STORAGE_DIR папкаи дигарро мегӯяд, мисол барои тест.
export const mediaFolder =
  resolve(
    process.env.MEDIA_STORAGE_DIR ||
      (blobStorage
        ? join(tmpdir(), 'uploads')
        : fileURLToPath(new URL('../../../uploads/', import.meta.url))),
  ) + sep

// Ҳадди андоза аз ТЗ, R-041. 1 МБ — 1 000 000 байт.
export const maxPhotoSize = 10_000_000
export const maxVideoSize = 50_000_000
export const maxVoiceSize = 5_000_000
export const maxSeconds = { STORY: 60, REEL: 90, POST: 180, MESSAGE: 60 }

// Форматро аз байтҳои аввал мебинем. Ба ном ва header бовар намекунем.
export function getPhotoType(start: Buffer) {
  if (start.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (start.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  const isWebp =
    start.subarray(0, 4).toString('latin1') === 'RIFF' &&
    start.subarray(8, 12).toString('latin1') === 'WEBP'
  if (isWebp) return 'image/webp'
  return null
}

// Ин видео ё овоз аст (MP4, MOV, WebM)? Пеш аз тамом шудани боркунӣ лозим, то ҳадди андозаро донем.
export function startsLikeRecord(start: Buffer) {
  return (
    start.subarray(4, 8).toString('latin1') === 'ftyp' ||
    start.subarray(0, 4).toString('hex') === '1a45dfa3'
  )
}

// Давомиро аз худи кадрҳо мешуморем: дар сарлавҳаи файл онро қалбакӣ кардан осон аст.
// Файл вайрон ё бе видео ва овоз бошад — null.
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
