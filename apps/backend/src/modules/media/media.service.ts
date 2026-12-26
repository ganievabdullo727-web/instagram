import { rm, stat } from 'node:fs/promises'
import { basename, resolve } from 'node:path'
import type { ErrorCode, MediaPurpose } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor, visibleStory } from '../access/access.service.js'
import { myConversations } from '../direct/direct.data.js'
import { avatarMimeType } from './avatar.service.js'
import { avatarStoragePath, mediaFolder } from './media.files.js'
import { dropFile, fetchFile } from './media.storage.js'

const storyLifetime = 24 * 60 * 60 * 1000

// Файл ҳоло ба ҳеҷ чиз начаспидааст.
const notAttached = {
  avatarOf: null,
  postMedia: null,
  story: null,
  reel: null,
  messages: { none: {} },
}

type StoredFile = { fileName: string; mimeType: string; purpose: MediaPurpose }

// Файлро дар диск меёбем. Дар Vercel аввал онро аз Blob мегирем.
async function findPath(
  media: StoredFile,
): Promise<{ path: string; mimeType: string } | ErrorCode> {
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

// GET /api/media/:mediaId · 013-AC8, 013-AC9
// До привязки файл видит только загрузивший. После — тот, кто видит аватар, пост, Story или Reel.
// Файл сообщения видят оба участника диалога, даже после отписки. Нет права — NOT_FOUND.
// path — полный путь к файлу на диске.
export async function getMediaFile(
  userId: string,
  mediaId: string,
): Promise<{ path: string; mimeType: string } | ErrorCode> {
  const author = visibleAuthor(userId)
  const { OR: storyRule } = visibleStory(userId)
  const visible = { author, AND: [{ OR: storyRule }] }
  const storyStart = new Date(Date.now() - storyLifetime)
  const media = await prisma.media.findFirst({
    where: {
      id: mediaId,
      OR: [
        { ownerId: userId, ...notAttached },
        { avatarOf: { isNot: null } },
        { postMedia: { post: { OR: [{ authorId: userId }, { archivedAt: null, author }] } } },
        { story: { OR: [{ authorId: userId }, { createdAt: { gt: storyStart }, ...visible }] } },
        { reel: { author } },
        {
          messages: {
            some: {
              conversation: myConversations(userId),
              // Капсулаи пӯшида: файлро танҳо фиристанда мебинад.
              OR: [{ openAt: null }, { openAt: { lte: new Date() } }, { senderId: userId }],
            },
          },
        },
      ],
    },
    select: { fileName: true, mimeType: true, purpose: true },
  })
  if (!media) return 'NOT_FOUND'
  return findPath(media)
}

// Файли чизе, ки аз он шикоят карданд. Танҳо барои админ.
export async function getReportFile(reportId: string) {
  const report = await prisma.report.findUnique({
    where: { id: reportId },
    select: {
      post: {
        select: { media: { orderBy: { position: 'asc' }, take: 1, select: { media: true } } },
      },
      reel: { select: { media: true } },
      story: { select: { media: true } },
    },
  })
  const media = report?.post?.media[0]?.media ?? report?.reel?.media ?? report?.story?.media
  if (!media) return null
  const file = await findPath(media)
  return typeof file === 'string' ? null : file
}

// Удаляет файл с диска. Вызывает 011 после удаления записи Media, 011-AC15.
export async function deleteMediaFile(fileName: string) {
  await rm(mediaFolder + fileName, { force: true })
  await dropFile('media/' + fileName)
}

// Баъди нест кардани аккаунт ё пост. Аватарҳо дар папкаи дигаранд.
export async function removeStoredFile(file: { fileName: string; purpose: MediaPurpose }) {
  if (file.purpose !== 'AVATAR') return deleteMediaFile(file.fileName)
  await rm(resolve(avatarStoragePath(), file.fileName), { force: true })
  await dropFile('avatars/' + file.fileName)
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
