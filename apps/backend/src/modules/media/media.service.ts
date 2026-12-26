import type { ErrorCode, MediaPurpose, UploadedMedia } from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { mkdir, open, rm, stat, unlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join, resolve, sep } from 'node:path'
import type { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { FilePathSource, Input, MP4, QTFF, WEBM } from 'mediabunny'
import sharp from 'sharp'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'
import { blobStorage, dropFile, fetchFile, keepFile } from './media.storage.js'

// 013 · Медиа · Dev 3 · Daler
// Порядок работы и общие функции: docs/backend.md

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

const storyLifetime = 24 * 60 * 60 * 1000

// Файл ещё не стал аватаром, частью поста, Story, Reel или сообщения.
const notAttached = { avatarOf: null, postMedia: null, story: null, reel: null, message: null }

// Формат по первым байтам файла. Имени и заголовку запроса не верим.
function getPhotoType(start: Buffer) {
  if (start.subarray(0, 3).toString('hex') === 'ffd8ff') return 'image/jpeg'
  if (start.subarray(0, 8).toString('hex') === '89504e470d0a1a0a') return 'image/png'
  const isWebp =
    start.subarray(0, 4).toString('latin1') === 'RIFF' &&
    start.subarray(8, 12).toString('latin1') === 'WEBP'
  if (isWebp) return 'image/webp'
  return null
}

// Похож ли файл на запись: MP4, MOV или WebM с видео или голосом. Нужно до конца загрузки, чтобы выбрать предел размера.
function startsLikeRecord(start: Buffer) {
  return (
    start.subarray(4, 8).toString('latin1') === 'ftyp' ||
    start.subarray(0, 4).toString('hex') === '1a45dfa3'
  )
}

// Длительность считается по самим кадрам: в заголовке файла её легко подделать.
// Файл без видео и звука или с повреждённым содержимым даёт null.
async function getRecordInfo(path: string) {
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

const avatarFormats = ['jpeg', 'png', 'webp']
const avatarMimeType = 'image/webp'

function avatarStoragePath() {
  return resolve(
    process.env.AVATAR_STORAGE_DIR ||
      (blobStorage
        ? join(tmpdir(), 'avatars')
        : fileURLToPath(new URL('../../../.media/avatars/', import.meta.url))),
  )
}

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

async function saveAvatar(userId: string, file: Readable): Promise<UploadedMedia | ErrorCode> {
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

// GET /api/media/:mediaId · 013-AC8, 013-AC9
// До привязки файл видит только загрузивший. После — тот, кто видит аватар, пост, Story или Reel.
// Файл сообщения видят оба участника диалога, даже после отписки. Нет права — NOT_FOUND.
// path — полный путь к файлу на диске.
export async function getMediaFile(
  userId: string,
  mediaId: string,
): Promise<{ path: string; mimeType: string } | ErrorCode> {
  const author = visibleAuthor(userId)
  const storyStart = new Date(Date.now() - storyLifetime)
  const media = await prisma.media.findFirst({
    where: {
      id: mediaId,
      OR: [
        { ownerId: userId, ...notAttached },
        { avatarOf: { isNot: null } },
        { postMedia: { post: { OR: [{ authorId: userId }, { archivedAt: null, author }] } } },
        { story: { OR: [{ authorId: userId }, { createdAt: { gt: storyStart }, author }] } },
        { reel: { author } },
        {
          message: {
            conversation: { OR: [{ firstUserId: userId }, { secondUserId: userId }] },
          },
        },
      ],
    },
    select: { fileName: true, mimeType: true, purpose: true },
  })
  if (!media) return 'NOT_FOUND'
  if (media.purpose === 'AVATAR') {
    if (media.mimeType !== avatarMimeType || basename(media.fileName) !== media.fileName)
      return 'NOT_FOUND'
    const path = resolve(avatarStoragePath(), media.fileName)
    await fetchFile('avatars/' + media.fileName, path)
    try {
      if (!(await stat(path)).isFile()) return 'NOT_FOUND'
    } catch (error) {
      if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return 'NOT_FOUND'
      throw error
    }
    return { path, mimeType: avatarMimeType }
  }
  await fetchFile('media/' + media.fileName, mediaFolder + media.fileName)
  return { path: mediaFolder + media.fileName, mimeType: media.mimeType }
}

// Удаляет файл с диска. Вызывает 011 после удаления записи Media, 011-AC15.
export async function deleteMediaFile(fileName: string) {
  await rm(mediaFolder + fileName, { force: true })
  await dropFile('media/' + fileName)
}

// Вызывают 002, 006, 009 и 011 перед привязкой · 013-AC5, 013-AC7, 013-AC10
// Все файлы мои, с нужным назначением и ещё нигде не использованы. Хотя бы один не подошёл или
// повторился — NOT_FOUND для всего набора.
export async function checkMedia(
  userId: string,
  mediaIds: string[],
  purpose: MediaPurpose,
): Promise<ErrorCode | undefined> {
  if (purpose === 'AVATAR') {
    if (mediaIds.length !== 1) return 'VALIDATION'
    const avatar = await prisma.media.findFirst({
      where: { id: mediaIds[0], ownerId: userId, purpose: 'AVATAR', kind: 'IMAGE', avatarOf: null },
      select: { id: true },
    })
    if (!avatar) return 'FORBIDDEN'
    return
  }
  const count = await prisma.media.count({
    where: { id: { in: mediaIds }, ownerId: userId, purpose, ...notAttached },
  })
  if (count !== mediaIds.length) return 'NOT_FOUND'
}
