import type { ErrorCode, MediaPurpose, UploadedMedia } from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { open, unlink } from 'node:fs/promises'
import type { Readable } from 'node:stream'
import { fileURLToPath } from 'node:url'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'

// 013 · Медиа · Dev 3 · Daler
// Порядок работы и общие функции: docs/backend.md

// Закрытая папка вне сайта: apps/backend/uploads. Файлы отдаёт только getMediaFile.
export const mediaFolder = fileURLToPath(new URL('../../../uploads/', import.meta.url))

// Пределы из ТЗ, R-041. На самой границе файл допустим. 1 МБ — 1 000 000 байт.
export const maxPhotoSize = 10_000_000
export const maxVideoSize = 50_000_000
export const maxVoiceSize = 5_000_000
export const maxSeconds = { STORY: 60, REEL: 90, POST: 180, VOICE: 60 }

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

// POST /api/media?purpose=POST · 013-AC1, 013-AC2, 013-AC3, 013-AC4, 013-AC6
// Пишет файл на диск частями. После предела остаток только дочитывается, чтобы клиент получил
// ответ FILE_TOO_LARGE. При любом отказе или обрыве недописанный файл удаляется.
// Пока принимает фото. Видео и голос получают FILE_TYPE, пока не измеряется длительность.
export async function saveMedia(
  userId: string,
  purpose: MediaPurpose,
  file: Readable,
): Promise<UploadedMedia | ErrorCode> {
  const fileName = randomUUID()
  const output = await open(mediaFolder + fileName, 'wx')
  let start = Buffer.alloc(0)
  let size = 0
  let saved = false

  try {
    for await (const chunk of file) {
      size += chunk.length
      if (size > maxPhotoSize) continue
      if (start.length < 12) start = Buffer.concat([start, chunk]).subarray(0, 12)
      await output.appendFile(chunk)
    }
    if (size > maxPhotoSize) return 'FILE_TOO_LARGE'
    const mimeType = getPhotoType(start)
    if (!mimeType || purpose === 'REEL') return 'FILE_TYPE'

    const media = await prisma.media.create({
      data: { ownerId: userId, purpose, kind: 'IMAGE', mimeType, fileName, size },
      select: { id: true, kind: true },
    })
    saved = true
    return { mediaId: media.id, kind: media.kind }
  } finally {
    await output.close()
    if (!saved) await unlink(mediaFolder + fileName)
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
    select: { fileName: true, mimeType: true },
  })
  if (!media) return 'NOT_FOUND'
  return { path: mediaFolder + media.fileName, mimeType: media.mimeType }
}

// Вызывают 002, 006, 009 и 011 перед привязкой · 013-AC5, 013-AC7, 013-AC10
// Все файлы мои, с нужным назначением и ещё нигде не использованы. Хотя бы один не подошёл или
// повторился — NOT_FOUND для всего набора.
export async function checkMedia(
  userId: string,
  mediaIds: string[],
  purpose: MediaPurpose,
): Promise<ErrorCode | undefined> {
  const count = await prisma.media.count({
    where: { id: { in: mediaIds }, ownerId: userId, purpose, ...notAttached },
  })
  if (count !== mediaIds.length) return 'NOT_FOUND'
}
