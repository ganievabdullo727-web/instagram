import type { CreatePostInput, ErrorCode, GridPage, Post, UpdatePostInput } from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 006 · Публикации и архив · Dev 2 · Murod
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// POST /api/posts · 006-AC1, 006-AC2, 006-AC3, 006-AC4
// Проверить все файлы через checkMedia с назначением POST. Пост и PostMedia с позициями
// записать одной транзакцией.
export async function createPost(
  userId: string,
  input: CreatePostInput,
): Promise<Post | ErrorCode> {
  return notReady('006 createPost', { userId, input })
}

// GET /api/posts/:postId · 006-AC6, 006-AC9, 006-AC11
// Один пост. Архивный видит только автор. Нет доступа или удалён — NOT_FOUND. Скрытое число
// лайков зрителю отдавать как null.
export async function getPost(userId: string, postId: string): Promise<Post | ErrorCode> {
  return notReady('006 getPost', { userId, postId })
}

// PATCH /api/posts/:postId · 006-AC5, 006-AC6, 006-AC7, 006-AC8
// Изменить подпись, скрыть число лайков, отключить комментарии. Автор стоит в условии
// updateMany. Чужой пост — NOT_FOUND.
export async function updatePost(
  userId: string,
  postId: string,
  input: UpdatePostInput,
): Promise<ErrorCode | undefined> {
  return notReady('006 updatePost', { userId, postId, input })
}

// DELETE /api/posts/:postId · 006-AC8, 006-AC11
// Удалить свой пост, активный или архивный.
export async function deletePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return notReady('006 deletePost', { userId, postId })
}

// PUT /api/posts/:postId/archive · 006-AC8, 006-AC9, 006-AC10
// Записать archivedAt. Только автор.
export async function archivePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return notReady('006 archivePost', { userId, postId })
}

// DELETE /api/posts/:postId/archive · 006-AC8, 006-AC9, 006-AC10
// Очистить archivedAt. Дату createdAt, лайки и комментарии не менять.
export async function restorePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return notReady('006 restorePost', { userId, postId })
}

// GET /api/me/archive · 006-AC9
// Мои посты с заполненным archivedAt.
export async function getPostArchive(userId: string, cursor?: string): Promise<GridPage> {
  return notReady('006 getPostArchive', { userId, cursor })
}
