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

// POST /api/media?purpose=POST · 013-AC1, 013-AC2, 013-AC3, 013-AC4, 013-AC6
// Читать поток и остановиться, когда размер превышен: FILE_TOO_LARGE. Тип определять по
// содержимому, не по заголовку: FILE_TYPE. Длительность измерять на сервере: FILE_TOO_LONG.
// Имя файла создаёт сервер. При отказе удалить недописанный файл.
export async function saveMedia(
  userId: string,
  purpose: MediaPurpose,
  file: Readable,
): Promise<UploadedMedia | ErrorCode> {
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
  return notReady('013 getMediaFile', { userId, mediaId })
}

// Вызывают 002, 006, 009 и 011 перед привязкой · 013-AC5, 013-AC7, 013-AC10
// Все файлы мои, с нужным назначением и ещё нигде не использованы. Иначе — код ошибки.
export async function checkMedia(
  userId: string,
  mediaIds: string[],
  purpose: MediaPurpose,
): Promise<ErrorCode | undefined> {
  return notReady('013 checkMedia', { userId, mediaIds, purpose })
}
