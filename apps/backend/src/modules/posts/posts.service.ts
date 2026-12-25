import type {
  CreatePostInput,
  ErrorCode,
  GridItem,
  GridPage,
  Post,
  UpdatePostInput,
} from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { checkMedia } from '../media/media.service.js'
import { visibleAuthor } from '../access/access.service.js'

// 006 · Публикации и архив · Dev 2 · Murod
// Порядок работы и общие функции: docs/backend.md

// POST /api/posts · 006-AC1, 006-AC2, 006-AC3, 006-AC4
// Проверить все файлы через checkMedia с назначением POST. Пост и PostMedia с позициями
// записать одной транзакцией.
export async function createPost(
  userId: string,
  input: CreatePostInput,
): Promise<Post | ErrorCode> {
  const { mediaIds, caption = '' } = input
  if (mediaIds.length < 1 || mediaIds.length > 10 || new Set(mediaIds).size !== mediaIds.length) {
    return 'VALIDATION'
  }

  const code = await checkMedia(userId, mediaIds, 'POST')
  if (code) return code

  try {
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
  } catch (error) {
    // Другой запрос мог привязать файл после checkMedia.
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002')
      return 'NOT_FOUND'
    throw error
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

// DELETE /api/posts/:postId · 006-AC7, 006-AC11
export async function deletePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return prisma.$transaction(async (tx) => {
    // При удалении поста база удалит и связи PostMedia. Сначала запоминаем ID файлов.
    const files = await tx.postMedia.findMany({
      where: { postId, post: { authorId: userId } },
      select: { mediaId: true },
    })
    const { count } = await tx.post.deleteMany({ where: { id: postId, authorId: userId } })
    if (count === 0) return 'NOT_FOUND'

    // Иначе 013 снова откроет автору файл как ещё не прикреплённый к посту.
    await tx.media.deleteMany({
      where: { id: { in: files.map((el) => el.mediaId) }, ownerId: userId, purpose: 'POST' },
    })
  })
}

// PUT /api/posts/:postId/archive · 006-AC8, 006-AC9, 006-AC10
// Записать archivedAt. Только автор.
export async function archivePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  const { count } = await prisma.post.updateMany({
    where: { id: postId, authorId: userId, archivedAt: null },
    data: { archivedAt: new Date() },
  })

  if (count > 0) return

  const archived = await prisma.post.findFirst({
    where: { id: postId, authorId: userId, archivedAt: { not: null } },
    select: { id: true },
  })

  if (!archived) return 'NOT_FOUND'
}

// DELETE /api/posts/:postId/archive · 006-AC8, 006-AC9, 006-AC10
// Очистить archivedAt. Дату createdAt, лайки и комментарии не менять.
export async function restorePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  const { count } = await prisma.post.updateMany({
    where: { id: postId, authorId: userId },
    data: { archivedAt: null },
  })

  if (count === 0) return 'NOT_FOUND'
}

// GET /api/me/archive · 006-AC9
// Мои посты с заполненным archivedAt.
export async function getPostArchive(userId: string, cursor?: string): Promise<GridPage> {
  const posts = await prisma.post.findMany({
    where: {
      authorId: userId,
      archivedAt: { not: null },
      media: { some: {} },
      ...olderThan(cursor),
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 21,
    select: {
      id: true,
      createdAt: true,
      media: {
        orderBy: { position: 'asc' },
        take: 1,
        select: { mediaId: true, media: { select: { kind: true } } },
      },
      _count: { select: { media: true } },
    },
  })

  const page = posts.slice(0, 20)
  const items: GridItem[] = page.map((el) => ({
    id: el.id,
    type: 'POST',
    mediaId: el.media[0].mediaId,
    mediaKind: el.media[0].media.kind === 'VIDEO' ? 'VIDEO' : 'IMAGE',
    mediaCount: el._count.media,
    createdAt: el.createdAt.toISOString(),
  }))

  return {
    items,
    nextCursor: posts.length > 20 ? makeCursor(page[page.length - 1]) : null,
  }
}
