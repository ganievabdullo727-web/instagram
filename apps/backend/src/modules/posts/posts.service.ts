import type { CreatePostInput, ErrorCode, Post, UpdatePostInput } from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { prisma } from '../../lib/prisma.js'
import { getTags } from '../../lib/text.js'
import { userCard } from '../../lib/user-card.js'
import { checkMedia } from '../media/media.service.js'
import { visibleAuthor } from '../access/access.service.js'
import { notifyMentions } from '../notifications/mentions.js'
import { sendEvent } from '../notifications/notifications.events.js'

// 006 · Пост ва архив · Dev 2 · Murod

// POST /api/posts · 006-AC1, 006-AC2, 006-AC3, 006-AC4
// Аввал ҳамаи файлҳоро месанҷем. Пост ва файлҳояш бо тартибашон
// якҷоя навишта мешаванд.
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
        tags: { create: getTags(caption).map((el) => ({ tag: el })) },
      },
      select: {
        id: true,
        caption: true,
        createdAt: true,
        author: { select: userCard },
        media: {
          orderBy: { position: 'asc' },
          select: { mediaId: true, media: { select: { kind: true } } },
        },
      },
    })

    // Ба онҳое, ки дар подпись бо @ навишта шудаанд, хабар меравад.
    const mention = { actorId: userId, ownerId: userId, text: caption, target: { postId: post.id } }
    const notices = await notifyMentions(prisma, mention)
    for (const el of notices) sendEvent({ ...el, id: randomUUID(), targetId: post.id })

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
    // Баъди санҷиш дархости дигар ин файлро гирифта метавонист.
    if (typeof error === 'object' && error && 'code' in error && error.code === 'P2002')
      return 'NOT_FOUND'
    throw error
  }
}

// GET /api/posts/:postId · 006-AC6, 006-AC9, 006-AC11
// Як пост. Архивиро танҳо муаллиф мебинад. Ҳақ нест ё нест шудааст — NOT_FOUND. Шумораи пинҳони
// лайк ба бинанда null меравад.
export async function getPost(userId: string, postId: string): Promise<Post | ErrorCode> {
  const post = await prisma.post.findFirst({
    where: {
      id: postId,
      author: visibleAuthor(userId),
      OR: [{ archivedAt: null }, { authorId: userId }],
    },
    include: {
      author: { select: userCard },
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
// Подпись, шумораи лайк ва комментарияро иваз мекунем. Муаллиф дар худи шарти
// updateMany меистад. Пости бегона — NOT_FOUND.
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
  if (input.caption === undefined) return
  // Подпись иваз шуд — хештегҳоро аз нав менависем.
  await prisma.postTag.deleteMany({ where: { postId } })
  await prisma.postTag.createMany({
    data: getTags(input.caption).map((el) => ({ postId, tag: el })),
    skipDuplicates: true,
  })
}

// DELETE /api/posts/:postId · 006-AC7, 006-AC11
export async function deletePost(userId: string, postId: string): Promise<ErrorCode | undefined> {
  return prisma.$transaction(async (tx) => {
    // Пост нест шавад, база PostMedia-ро ҳам нест мекунад. Барои ҳамин аввал ID-и файлҳоро мегирем.
    const files = await tx.postMedia.findMany({
      where: { postId, post: { authorId: userId } },
      select: { mediaId: true },
    })
    const { count } = await tx.post.deleteMany({ where: { id: postId, authorId: userId } })
    if (count === 0) return 'NOT_FOUND'

    // Набошад файл боз чун файли истифоданашуда кушода мешавад.
    await tx.media.deleteMany({
      where: { id: { in: files.map((el) => el.mediaId) }, ownerId: userId, purpose: 'POST' },
    })
  })
}
