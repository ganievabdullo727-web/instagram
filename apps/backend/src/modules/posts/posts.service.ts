import type { CreatePostInput, ErrorCode, GridPage, Post, UpdatePostInput } from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'
import { prisma } from '../../lib/prisma.js'
import { checkMedia } from '../media/media.service.js'
import { visibleAuthor } from '../access/access.service.js'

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
  const { mediaIds, caption } = input
  if (mediaIds.length < 1 || mediaIds.length > 10 || new Set(mediaIds).size !== mediaIds.length) {
    return 'VALIDATION'
  }

  const code = await checkMedia(userId, mediaIds, 'POST')
  if (code) return code

  const post = await prisma.post.create({
    data: {
      authorId: userId,
      caption,
      media: { create: mediaIds.map((el, index) => ({ mediaId: el, position: index })) },
    },
    select: {
      id: true,
      caption: true,
      createdAt: true,
      author: { select: { id: true, username: true, fullName: true, avatarId: true } },
      media: {
        orderBy: { position: 'asc' },
        select: { mediaId: true, media: { select: { kind: true } } },
      },
    },
  })

  return {
    id: post.id,
    author: post.author,
    caption: post.caption,
    createdAt: post.createdAt.toISOString(),
    media: post.media.map((el) => ({
      mediaId: el.mediaId,
      kind: el.media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
    })),
    liked: false,
    saved: false,
    likeCount: 0,
    commentCount: 0,
    hideLikes: false,
    commentsDisabled: false,
    archived: false,
  }
}

// GET /api/posts/:postId · 006-AC6, 006-AC9, 006-AC11
// Один пост. Архивный видит только автор. Нет доступа или удалён — NOT_FOUND. Скрытое число
// лайков зрителю отдавать как null.
export async function getPost(userId: string, postId: string): Promise<Post | ErrorCode> {
  const post = await prisma.post.findFirst({
    where: {
      id: postId,
      author: visibleAuthor(userId),
      OR: [{ archivedAt: null }, { authorId: userId }],
    },
    include: {
      author: { select: { id: true, username: true, fullName: true, avatarId: true } },
      media: { orderBy: { position: 'asc' }, include: { media: { select: { kind: true } } } },
      likes: { where: { userId }, select: { userId: true } },
      saved: { where: { userId }, select: { userId: true } },
      _count: { select: { likes: true, comments: true } },
    },
  })
  if (!post) return 'NOT_FOUND'

  const isOwner = post.authorId === userId
  return {
    id: post.id,
    author: post.author,
    caption: post.caption,
    createdAt: post.createdAt.toISOString(),
    media: post.media.map((el) => ({
      mediaId: el.mediaId,
      kind: el.media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
    })),
    liked: post.likes.length > 0,
    saved: post.saved.length > 0,
    likeCount: post.hideLikes && !isOwner ? null : post._count.likes,
    commentCount: post.commentsDisabled ? 0 : post._count.comments,
    commentsDisabled: post.commentsDisabled,
    hideLikes: isOwner && post.hideLikes,
    archived: post.archivedAt !== null,
  }
}

// PATCH /api/posts/:postId · 006-AC5, 006-AC6, 006-AC7, 006-AC8
// Изменить подпись, скрыть число лайков, отключить комментарии. Автор стоит в условии
// updateMany. Чужой пост — NOT_FOUND.
export async function updatePost(
  userId: string,
  postId: string,
  input: UpdatePostInput,
): Promise<ErrorCode | undefined> {
  const { count } = await prisma.post.updateMany({
    where: { id: postId, authorId: userId },
    data: input,
  })
  if (count === 0) return 'NOT_FOUND'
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
