import type {
  CreateReelInput,
  CreateStoryInput,
  ErrorCode,
  Reel,
  ReelPage,
  Story,
  StoryAuthor,
  StoryPage,
  UserCardPage,
} from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor } from '../access/access.service.js'
import { notReady } from '../../lib/not-ready.js'

// 009 · Stories и Reels · Dev 2 · Murod
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/stories · 009-AC1, 009-AC2, 009-AC12
// Полоса историй: я и мои одобренные подписки с активными Stories. hasUnseen — есть
// непросмотренная.
export async function getStoryAuthors(userId: string): Promise<StoryAuthor[]> {
  return notReady('009 getStoryAuthors', { userId })
}

// GET /api/stories/users/:username · 009-AC1, 009-AC2, 009-AC6, 009-AC7, 009-AC12
// Активные Stories одного автора, сначала старые. Активна, пока прошло меньше 24 часов по
// часам сервера.
export async function getUserStories(
  userId: string,
  username: string,
): Promise<Story[] | ErrorCode> {
  return notReady('009 getUserStories', { userId, username })
}

// POST /api/stories · 009-AC1, 009-AC9
// Проверить файл через checkMedia с назначением STORY.
export async function createStory(
  userId: string,
  input: CreateStoryInput,
): Promise<Story | ErrorCode> {
  return notReady('009 createStory', { userId, input })
}

// DELETE /api/stories/:storyId · 009-AC4, 009-AC5
// Удалить свою Story, активную или из архива.
export async function deleteStory(userId: string, storyId: string): Promise<ErrorCode | undefined> {
  return notReady('009 deleteStory', { userId, storyId })
}

// PUT /api/stories/:storyId/like · 009-AC3, 009-AC11
// Лайк активной доступной Story. Срок истёк — NOT_FOUND. Уведомление STORY_LIKE.
export async function setStoryLike(
  userId: string,
  storyId: string,
): Promise<ErrorCode | undefined> {
  return notReady('009 setStoryLike', { userId, storyId })
}

// DELETE /api/stories/:storyId/like · 009-AC3, 009-AC11
// Удалить только свой лайк.
export async function removeStoryLike(
  userId: string,
  storyId: string,
): Promise<ErrorCode | undefined> {
  return notReady('009 removeStoryLike', { userId, storyId })
}

// PUT /api/stories/:storyId/view · 009-AC12
// Записать просмотр один раз. Свой просмотр не считать.
export async function viewStory(userId: string, storyId: string): Promise<ErrorCode | undefined> {
  return notReady('009 viewStory', { userId, storyId })
}

// GET /api/stories/:storyId/viewers · 009-AC14
// Кто смотрел. Видит только автор, остальным — NOT_FOUND.
export async function getStoryViewers(
  userId: string,
  storyId: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  return notReady('009 getStoryViewers', { userId, storyId, cursor })
}

// GET /api/me/archive/stories · 009-AC6, 009-AC7, 009-AC8
// Мои Stories, которым 24 часа и больше.
export async function getStoryArchive(userId: string, cursor?: string): Promise<StoryPage> {
  return notReady('009 getStoryArchive', { userId, cursor })
}

// GET /api/reels · 009-AC1, 009-AC2
// Reels видимых авторов, новые сверху.
export async function getReels(userId: string, cursor?: string): Promise<ReelPage> {
  return notReady('009 getReels', { userId, cursor })
}

// POST /api/reels · 009-AC1, 009-AC10
// Проверить файл через checkMedia с назначением REEL. Фото не подходит.
export async function createReel(
  userId: string,
  input: CreateReelInput,
): Promise<Reel | ErrorCode> {
  return notReady('009 createReel', { userId, input })
}

// GET /api/reels/:reelId · 009-AC2, 009-AC5
// Один Reel. Нет доступа или удалён — NOT_FOUND.
export async function getReel(userId: string, reelId: string): Promise<Reel | ErrorCode> {
  const reel = await prisma.reel.findFirst({
    where: { id: reelId, author: visibleAuthor(userId) },
    select: {
      id: true,
      mediaId: true,
      caption: true,
      createdAt: true,
      author: { select: { id: true, username: true, fullName: true, avatarId: true } },
      saved: { where: { userId }, select: { userId: true } },
      likes: { where: { userId }, select: { userId: true } },
      _count: { select: { likes: true } },
    },
  })
  if (!reel) return 'NOT_FOUND'

  return {
    id: reel.id,
    author: reel.author,
    mediaId: reel.mediaId,
    caption: reel.caption,
    createdAt: reel.createdAt.toISOString(),
    saved: reel.saved.length > 0,
    liked: reel.likes.length > 0,
    likeCount: reel._count.likes,
  }
}

// DELETE /api/reels/:reelId · 009-AC4, 009-AC5
// Удалить свой Reel.
export async function deleteReel(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  return notReady('009 deleteReel', { userId, reelId })
}

// PUT /api/reels/:reelId/like · 009-AC3
// Лайк доступного Reel. Уведомление REEL_LIKE.
export async function setReelLike(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  return notReady('009 setReelLike', { userId, reelId })
}

// DELETE /api/reels/:reelId/like · 009-AC3
// Удалить только свой лайк.
export async function removeReelLike(
  userId: string,
  reelId: string,
): Promise<ErrorCode | undefined> {
  return notReady('009 removeReelLike', { userId, reelId })
}
