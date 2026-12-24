import { randomUUID } from 'node:crypto'
import { mkdir, stat, unlink, writeFile } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import { prisma } from '../../lib/prisma.js'
import type { ErrorCode, MediaPurpose, UploadedMedia } from '@instagram/shared'
import type { Readable } from 'node:stream'
import { notReady } from '../../lib/not-ready.js'

// 013 · Медиа · Dev 3 · Daler
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// Пределы из ТЗ, R-041. На самой границе файл допустим. 1 МБ — 1 000 000 байт.
export const maxPhotoSize = 10_000_000
export const maxVideoSize = 50_000_000
export const maxVoiceSize = 5_000_000
export const maxSeconds = { STORY: 60, REEL: 90, POST: 180, VOICE: 60 }

const avatarFormats = ['jpeg', 'png', 'webp']
const avatarMimeType = 'image/webp'

function avatarStoragePath() {
  return resolve(
    process.env.AVATAR_STORAGE_DIR ||
      fileURLToPath(new URL('../../../.media/avatars/', import.meta.url)),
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
    throw error
  }
}

// POST /api/media?purpose=POST · 013-AC1, 013-AC2, 013-AC3, 013-AC4, 013-AC6
// Читать поток и остановиться, когда размер превышен: FILE_TOO_LARGE. Тип определять по
// содержимому, не по заголовку: FILE_TYPE. Длительность измерять на сервере: FILE_TOO_LONG.
// Имя файла создаёт сервер. При отказе удалить недописанный файл.
export async function saveMedia(
  userId: string,
  purpose: MediaPurpose,
  file: Readable,
): Promise<UploadedMedia | ErrorCode> {
  if (purpose === 'AVATAR') return saveAvatar(userId, file)
  return notReady('013 saveMedia', { userId, purpose, file })
}

// GET /api/media/:mediaId · 013-AC8, 013-AC9
// До привязки файл видит только загрузивший. После — тот, кто видит аватар, пост, Story или Reel.
// Файл сообщения видят оба участника диалога, даже после отписки. Нет права — NOT_FOUND.
// path — полный путь к файлу на диске.
export async function getMediaFile(
  userId: string,
  mediaId: string,
): Promise<{ path: string; mimeType: string } | ErrorCode> {
  const media = await prisma.media.findUnique({
    where: { id: mediaId },
    select: {
      purpose: true,
      kind: true,
      ownerId: true,
      fileName: true,
      mimeType: true,
      avatarOf: { select: { id: true } },
    },
  })
  if (!media) return 'NOT_FOUND'
  if (media.purpose !== 'AVATAR') return notReady('013 getMediaFile', { userId, mediaId })
  if (media.ownerId !== userId && !media.avatarOf) return 'NOT_FOUND'
  if (
    media.kind !== 'IMAGE' ||
    media.mimeType !== avatarMimeType ||
    basename(media.fileName) !== media.fileName
  )
    return 'NOT_FOUND'

  const path = resolve(avatarStoragePath(), media.fileName)
  try {
    if (!(await stat(path)).isFile()) return 'NOT_FOUND'
  } catch (error) {
    if (error instanceof Error && 'code' in error && error.code === 'ENOENT') return 'NOT_FOUND'
    throw error
  }
  return { path, mimeType: avatarMimeType }
}

// Вызывают 002, 006, 009 и 011 перед привязкой · 013-AC5, 013-AC7, 013-AC10
// Все файлы мои, с нужным назначением и ещё нигде не использованы. Иначе — код ошибки.
export async function checkMedia(
  userId: string,
  mediaIds: string[],
  purpose: MediaPurpose,
): Promise<ErrorCode | undefined> {
  if (purpose !== 'AVATAR') return notReady('013 checkMedia', { userId, mediaIds, purpose })
  if (mediaIds.length !== 1) return 'VALIDATION'
  const avatar = await prisma.media.findFirst({
    where: { id: mediaIds[0], ownerId: userId, purpose: 'AVATAR', kind: 'IMAGE', avatarOf: null },
    select: { id: true },
  })
  if (!avatar) return 'FORBIDDEN'
}
