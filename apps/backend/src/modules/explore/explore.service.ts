import type { ErrorCode, GridPage } from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 008 · Explore и сохранённое · Dev 2 · Murod
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/explore · 008-AC1, 008-AC2, 008-AC3, 008-AC4, 008-AC5
// Посты и Reels только открытых профилей. Балл: лайки и видимые комментарии с ответами, у
// Reels только лайки. При равенстве выше новые. Балл в ответ не отдавать.
export async function getExplore(userId: string, cursor?: string): Promise<GridPage> {
  return notReady('008 getExplore', { userId, cursor })
}

// GET /api/me/saved · 008-AC8, 008-AC9, 008-AC10
// Мои закладки, посты и Reels вместе. Удалённое, архивное и закрытое для меня не показывать.
export async function getSaved(userId: string, cursor?: string): Promise<GridPage> {
  return notReady('008 getSaved', { userId, cursor })
}

// PUT /api/me/saved/posts/:postId · 008-AC6, 008-AC7, 008-AC10
// Сохранить доступный пост. Повтор не создаёт дубль.
export async function savePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return notReady('008 savePost', { userId, postId })
}

// DELETE /api/me/saved/posts/:postId · 008-AC6, 008-AC7, 008-AC10
// Убрать только свою закладку.
export async function unsavePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return notReady('008 unsavePost', { userId, postId })
}

// PUT /api/me/saved/reels/:reelId · 008-AC6, 008-AC7, 008-AC10
// Сохранить доступный Reel. Повтор не создаёт дубль.
export async function saveReel(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  return notReady('008 saveReel', { userId, reelId })
}

// DELETE /api/me/saved/reels/:reelId · 008-AC6, 008-AC7, 008-AC10
// Убрать только свою закладку.
export async function unsaveReel(userId: string, reelId: string): Promise<ErrorCode | undefined> {
  return notReady('008 unsaveReel', { userId, reelId })
}
