import { describe, expect, it, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { postsRouter } from '../src/modules/posts/posts.router.js'
import { archivePost, getPostArchive, restorePost } from '../src/modules/posts/archive.service.js'
import { createPost, deletePost, getPost } from '../src/modules/posts/posts.service.js'
import { createComment, getComments } from '../src/modules/comments/comments.service.js'
import { checkMedia } from '../src/modules/media/media.service.js'
import { visibleAuthor } from '../src/modules/access/access.service.js'
import { prisma } from '../src/lib/prisma.js'

vi.mock('../src/modules/media/media.service.js', () => ({ checkMedia: vi.fn() }))
vi.mock('../src/lib/prisma.js', () => ({
  prisma: {
    $transaction: vi.fn(async (action) => action(prisma)),
    postMedia: { findMany: vi.fn() },
    media: { deleteMany: vi.fn() },
    postTag: { deleteMany: vi.fn(), createMany: vi.fn() },
    post: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
      deleteMany: vi.fn(),
      create: vi.fn(async ({ data }) => ({
        id: 'post',
        author: { id: data.authorId, username: 'tester', fullName: 'Тест', avatarId: null },
        createdAt: new Date(),
        caption: data.caption,
        media: data.media.create.map((el: { mediaId: string }) => ({
          ...el,
          media: { kind: el.mediaId.slice(0, 5) === 'video' ? 'VIDEO' : 'IMAGE' },
        })),
      })),
    },
  },
}))

vi.mock('../src/modules/access/access.service.js', () => ({
  visibleAuthor: vi.fn(() => ({ isPrivate: false })),
  notBlocked: vi.fn(() => ({})),
}))

// 006 · Dev 2 · Murod. Строки взяты из changes/006-posts/plan.md.
// Берите одну: замените it.todo на it, увидьте падение, потом пишите логику.
describe('006 posts', () => {
  it('[006-AC9] проверяет доступ и архив при чтении поста', async () => {
    vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(null)
    expect(await getPost('viewer', 'post')).toBe('NOT_FOUND')
    expect(prisma.post.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: 'post',
          author: { isPrivate: false },
          OR: [{ archivedAt: null }, { authorId: 'viewer' }],
        },
      }),
    )
  })
  it('[006-AC1][006-AC2] проверяет медиа и записывает позиции вместе с постом', async () => {
    for (const mediaIds of [['photo'], ['video'], ['video', 'photo']]) {
      for (const caption of ['', 'Описание']) {
        const post = await createPost('author', { mediaIds, caption })
        expect(checkMedia).toHaveBeenCalledWith('author', mediaIds, 'POST')
        expect(prisma.post.create).toHaveBeenCalledWith(
          expect.objectContaining({
            data: {
              authorId: 'author',
              caption,
              media: { create: mediaIds.map((el, index) => ({ mediaId: el, position: index })) },
              tags: { create: [] },
            },
          }),
        )
        expect(post).toMatchObject({
          caption,
          media: mediaIds.map((el) => ({ mediaId: el, kind: el === 'video' ? 'VIDEO' : 'IMAGE' })),
        })
      }
    }
  })

  it('[006-AC2] при повторном чтении сохраняет порядок 2 и 10 фото и видео', async () => {
    const ids = [
      'video1',
      'photo1',
      'video2',
      'photo2',
      'video3',
      'photo3',
      'video4',
      'photo4',
      'video5',
      'photo5',
    ]
    for (const mediaIds of [ids.slice(0, 2), ids]) {
      const media = mediaIds.map((el, index) => ({
        mediaId: el,
        kind: index % 2 === 0 ? 'VIDEO' : 'IMAGE',
      }))
      const post = {
        id: 'post',
        authorId: 'author',
        author: { id: 'author', username: 'tester', fullName: 'Автор', avatarId: null },
        createdAt: new Date(),
        archivedAt: null,
        caption: '',
        hideLikes: false,
        commentsDisabled: false,
        media: media.map((el) => ({ mediaId: el.mediaId, media: { kind: el.kind } })),
        likes: [],
        saved: [],
        _count: { likes: 0, comments: 0 },
      }
      vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(post)
      expect(await createPost('author', { mediaIds })).toMatchObject({ media })
      expect(prisma.post.create).toHaveBeenLastCalledWith(
        expect.objectContaining({
          data: {
            authorId: 'author',
            caption: '',
            media: { create: mediaIds.map((el, index) => ({ mediaId: el, position: index })) },
            tags: { create: [] },
          },
        }),
      )
      expect(await getPost('author', post.id)).toMatchObject({ media, caption: '' })
      expect(prisma.post.findFirst).toHaveBeenLastCalledWith(
        expect.objectContaining({
          include: expect.objectContaining({
            media: expect.objectContaining({ orderBy: { position: 'asc' } }),
          }),
        }),
      )
    }
  })

  it('[006-AC3][006-AC4] отклоняет 0, 11 и повторяющиеся файлы до проверки медиа', async () => {
    vi.clearAllMocks()
    for (const mediaIds of [
      [],
      ['a', 'a'],
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
    ]) {
      expect(await createPost('author', { mediaIds, caption: '' })).toBe('VALIDATION')
    }
    expect(checkMedia).not.toHaveBeenCalled()
    expect(prisma.post.create).not.toHaveBeenCalled()
  })

  it('[006-AC4] если файл заняли после проверки, отклоняет весь набор', async () => {
    const input = { mediaIds: ['photo', 'video'] }
    vi.mocked(prisma.post.create).mockRejectedValueOnce({ code: 'P2002' })
    expect(await createPost('author', input)).toBe('NOT_FOUND')
    vi.mocked(prisma.post.create).mockRejectedValueOnce(new Error('Сбой записи'))
    await expect(createPost('author', input)).rejects.toThrow('Сбой записи')
  })

  it('[006-AC4] чужой файл в середине не оставляет поста и связей', async () => {
    vi.clearAllMocks()
    const mediaIds = ['a', 'foreign', 'b']
    vi.mocked(checkMedia).mockResolvedValueOnce('FORBIDDEN')
    expect(await createPost('author', { mediaIds, caption: '' })).toBe('FORBIDDEN')
    expect(checkMedia).toHaveBeenCalledWith('author', mediaIds, 'POST')
    expect(prisma.post.create).not.toHaveBeenCalled()
  })
  describe('POST и PATCH /posts', () => {
    const postId = '00000000-0000-4000-8000-000000000006'
    const path = '/posts/' + postId
    const app = express()
    app.use(express.json())
    app.use((_request, response, next) => {
      response.locals.userId = 'viewer'
      next()
    })
    app.use(postsRouter)

    it('[006-AC1] принимает пост без поля caption, но проверяет переданную подпись', async () => {
      const mediaIds = ['00000000-0000-4000-8000-000000000001']
      const result = await request(app).post('/posts').send({ mediaIds }).expect(201)
      expect(result.body.caption).toBe('')
      expect(result.body.media).toEqual([{ mediaId: mediaIds[0], kind: 'IMAGE' }])
      await request(app).post('/posts').send({ mediaIds, caption: null }).expect(400)
      await request(app)
        .post('/posts')
        .send({ mediaIds, caption: 'a'.repeat(2201) })
        .expect(400)
    })

    it('[006-AC6] меняет каждую настройку отдельно', async () => {
      for (const input of [
        { hideLikes: true },
        { commentsDisabled: true },
        { hideLikes: false },
        { commentsDisabled: false },
      ]) {
        vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 1 })
        await request(app).patch(path).send(input).expect(204)
        expect(prisma.post.updateMany).toHaveBeenLastCalledWith({
          where: { id: postId, authorId: 'viewer' },
          data: input,
        })
      }
    })

    it('[006-AC7] отклоняет изменение настроек чужого поста', async () => {
      for (const input of [{ hideLikes: true }, { commentsDisabled: true }]) {
        vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 0 })
        await request(app).patch(path).send(input).expect(404, { code: 'NOT_FOUND' })
      }
    })

    it('[006-AC6] показывает счётчики с учётом настроек и автора', async () => {
      for (const hideLikes of [true, false]) {
        for (const commentsDisabled of [true, false]) {
          const post = {
            id: postId,
            authorId: 'author',
            author: { id: 'author', username: 'demo', fullName: 'Демо', avatarId: null },
            createdAt: new Date(),
            archivedAt: null,
            caption: '',
            hideLikes,
            commentsDisabled,
            media: [{ mediaId: 'photo', media: { kind: 'IMAGE' } }],
            likes: [],
            saved: [],
            _count: { likes: 15, comments: 7 },
          }

          vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(post)
          expect(await getPost('viewer', postId)).toMatchObject({
            likeCount: hideLikes ? null : 15,
            hideLikes: false,
            commentsDisabled,
            commentCount: commentsDisabled ? 0 : 7,
          })

          vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(post)
          expect(await getPost('author', postId)).toMatchObject({
            likeCount: 15,
            hideLikes,
            commentsDisabled,
            commentCount: commentsDisabled ? 0 : 7,
          })
        }
      }
    })

    it('[006-AC5] меняет только описание, в том числе на пустое', async () => {
      for (const caption of ['Новая подпись', '']) {
        vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 1 })
        await request(app)
          .patch(path)
          .send({ caption: ' ' + caption + ' ' })
          .expect(204)
        expect(prisma.post.updateMany).toHaveBeenLastCalledWith({
          where: { id: postId, authorId: 'viewer' },
          data: { caption },
        })
      }
    })

    it('[006-AC7] для чужого или отсутствующего поста возвращает 404', async () => {
      vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 0 })
      await request(app)
        .patch(path)
        .send({ caption: 'Изменение' })
        .expect(404, { code: 'NOT_FOUND' })
    })

    it('[006-AC8] отклоняет замену файлов, порядка и автора до записи', async () => {
      vi.clearAllMocks()
      for (const fields of [{ mediaIds: [postId] }, { position: 1 }, { authorId: postId }]) {
        await request(app)
          .patch(path)
          .send({ caption: 'Подмена', ...fields })
          .expect(400)
      }
      expect(prisma.post.updateMany).not.toHaveBeenCalled()
    })
  })
  it('[006-AC6][007-AC9] 007 отклоняет комментарии и ответы при отключении обсуждения', async () => {
    const post = {
      id: 'post',
      authorId: 'owner',
      createdAt: new Date(),
      archivedAt: null,
      caption: '',
      hideLikes: false,
      commentsDisabled: true,
    }
    vi.mocked(prisma.post.findFirst)
      .mockResolvedValueOnce(post)
      .mockResolvedValueOnce(post)
      .mockResolvedValueOnce(post)
    expect(await getComments('viewer', { postId: post.id })).toBe('COMMENTS_DISABLED')
    expect(await createComment('viewer', { postId: post.id }, { text: 'Текст' })).toBe(
      'COMMENTS_DISABLED',
    )
    expect(
      await createComment('owner', { postId: post.id }, { text: 'Ответ', parentId: 'parent' }),
    ).toBe('COMMENTS_DISABLED')
  })

  it('[006-AC9][006-AC10] меняет только archivedAt у своего поста', async () => {
    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 1 })
    expect(await archivePost('owner', 'post')).toBeUndefined()
    expect(prisma.post.updateMany).toHaveBeenLastCalledWith({
      where: { id: 'post', authorId: 'owner', archivedAt: null },
      data: { archivedAt: expect.any(Date) },
    })

    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 1 })
    expect(await restorePost('owner', 'post')).toBeUndefined()
    expect(prisma.post.updateMany).toHaveBeenLastCalledWith({
      where: { id: 'post', authorId: 'owner' },
      data: { archivedAt: null },
    })
  })

  it('[006-AC9] повторный запрос сохраняет исходную дату архивации', async () => {
    vi.clearAllMocks()
    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 0 })
    vi.mocked(prisma.post.findFirst).mockResolvedValueOnce({
      id: 'post',
      authorId: 'owner',
      createdAt: new Date('2026-01-01T12:00:00Z'),
      archivedAt: new Date('2026-01-02T12:00:00Z'),
      caption: '',
      hideLikes: false,
      commentsDisabled: false,
    })

    expect(await archivePost('owner', 'post')).toBeUndefined()
    expect(prisma.post.updateMany).toHaveBeenCalledTimes(1)
    expect(prisma.post.updateMany).toHaveBeenCalledWith({
      where: { id: 'post', authorId: 'owner', archivedAt: null },
      data: { archivedAt: expect.any(Date) },
    })
  })

  it('[006-AC7] не даёт менять архив другого автора', async () => {
    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 0 })
    vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(null)
    expect(await archivePost('viewer', 'post')).toBe('NOT_FOUND')
    expect(prisma.post.findFirst).toHaveBeenLastCalledWith({
      where: { id: 'post', authorId: 'viewer', archivedAt: { not: null } },
      select: { id: true },
    })

    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 0 })
    expect(await restorePost('viewer', 'post')).toBe('NOT_FOUND')
  })

  it('[006-AC9] возвращает 20 своих постов и курсор последнего', async () => {
    const date = new Date('2026-01-01T12:00:00Z')
    const posts = Array.from({ length: 21 }, (_, index) => ({
      id: 'post-' + (30 - index),
      authorId: 'owner',
      createdAt: date,
      archivedAt: date,
      caption: '',
      hideLikes: false,
      commentsDisabled: false,
      media: [{ mediaId: 'video', media: { kind: 'VIDEO' } }],
      _count: { media: 2 },
    }))

    vi.mocked(prisma.post.findMany).mockResolvedValueOnce(posts)
    const page = await getPostArchive('owner')
    expect(prisma.post.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: { authorId: 'owner', archivedAt: { not: null }, media: { some: {} } },
        take: 21,
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      }),
    )
    expect(page.items).toHaveLength(20)
    expect(page.items[0]).toMatchObject({ mediaKind: 'VIDEO', mediaCount: 2 })
    expect(page.nextCursor).toBe('2026-01-01T12:00:00.000Z_post-11')

    vi.mocked(prisma.post.findMany).mockResolvedValueOnce([posts[20]])
    const last = await getPostArchive('owner', page.nextCursor ?? undefined)
    expect(prisma.post.findMany).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: {
          authorId: 'owner',
          archivedAt: { not: null },
          media: { some: {} },
          OR: [{ createdAt: { lt: date } }, { createdAt: date, id: { lt: 'post-11' } }],
        },
      }),
    )
    expect(last.items.map((el) => el.id)).toEqual(['post-10'])
    expect(last.nextCursor).toBeNull()
  })

  it('[006-AC9][006-AC10] после восстановления заново проверяет доступ и возвращает дату и отклики', async () => {
    const post = {
      id: 'post',
      authorId: 'owner',
      author: { id: 'owner', username: 'owner', fullName: 'Автор', avatarId: null },
      createdAt: new Date('2026-01-01T12:00:00Z'),
      archivedAt: null,
      caption: 'Фото',
      hideLikes: false,
      commentsDisabled: false,
      media: [{ mediaId: 'photo', media: { kind: 'IMAGE' } }],
      likes: [{ userId: 'viewer' }],
      saved: [],
      _count: { likes: 3, comments: 2 },
    }
    vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(post)
    const original = await getPost('viewer', post.id)
    expect(original).toMatchObject({
      createdAt: post.createdAt.toISOString(),
      liked: true,
      likeCount: 3,
      commentCount: 2,
    })
    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 1 })
    await archivePost('owner', post.id)
    vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(null)
    expect(await getPost('viewer', post.id)).toBe('NOT_FOUND')

    vi.mocked(prisma.post.updateMany).mockResolvedValueOnce({ count: 1 })
    await restorePost('owner', post.id)
    const audience = { followers: { some: { followerId: 'viewer' } } }
    vi.mocked(visibleAuthor).mockReturnValueOnce(audience)
    vi.mocked(prisma.post.findFirst).mockResolvedValueOnce(post)
    expect(await getPost('viewer', post.id)).toEqual(original)
    expect(visibleAuthor).toHaveBeenLastCalledWith('viewer')
    expect(prisma.post.findFirst).toHaveBeenLastCalledWith(
      expect.objectContaining({ where: expect.objectContaining({ author: audience }) }),
    )
  })

  it('[006-AC7][006-AC11] чужой или уже удалённый пост не меняет файлы', async () => {
    vi.clearAllMocks()
    vi.mocked(prisma.postMedia.findMany).mockResolvedValueOnce([])
    vi.mocked(prisma.post.deleteMany).mockResolvedValueOnce({ count: 0 })
    expect(await deletePost('viewer', 'post')).toBe('NOT_FOUND')
    expect(prisma.post.deleteMany).toHaveBeenCalledWith({
      where: { id: 'post', authorId: 'viewer' },
    })
    expect(prisma.media.deleteMany).not.toHaveBeenCalled()
  })

  it('[006-AC11] удаляет пост и только его файлы в одной транзакции', async () => {
    vi.clearAllMocks()
    vi.mocked(prisma.postMedia.findMany).mockResolvedValueOnce([
      { postId: 'post', mediaId: 'first', position: 0 },
      { postId: 'post', mediaId: 'second', position: 1 },
    ])
    vi.mocked(prisma.post.deleteMany).mockResolvedValueOnce({ count: 1 })
    vi.mocked(prisma.media.deleteMany).mockResolvedValueOnce({ count: 2 })
    expect(await deletePost('owner', 'post')).toBeUndefined()
    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(prisma.postMedia.findMany).toHaveBeenCalledWith({
      where: { postId: 'post', post: { authorId: 'owner' } },
      select: { mediaId: true },
    })
    expect(prisma.post.deleteMany).toHaveBeenCalledWith({
      where: { id: 'post', authorId: 'owner' },
    })
    expect(prisma.media.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ['first', 'second'] }, ownerId: 'owner', purpose: 'POST' },
    })
  })
})
