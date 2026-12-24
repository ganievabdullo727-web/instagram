import { describe, expect, it, vi } from 'vitest'
import express from 'express'
import request from 'supertest'
import { postsRouter } from '../src/modules/posts/posts.router.js'
import {
  archivePost,
  createPost,
  getPost,
  getPostArchive,
  restorePost,
} from '../src/modules/posts/posts.service.js'
import { checkMedia } from '../src/modules/media/media.service.js'
import { prisma } from '../src/lib/prisma.js'

vi.mock('../src/modules/media/media.service.js', () => ({ checkMedia: vi.fn() }))
vi.mock('../src/lib/prisma.js', () => ({
  prisma: {
    post: {
      findFirst: vi.fn(),
      findMany: vi.fn(),
      updateMany: vi.fn(),
      create: vi.fn(async ({ data }) => ({
        id: 'post',
        author: { id: data.authorId, username: 'tester', fullName: 'Тест', avatarId: null },
        createdAt: new Date(),
        caption: data.caption,
        media: data.media.create.map((el: { mediaId: string }) => ({
          ...el,
          media: { kind: el.mediaId === 'video' ? 'VIDEO' : 'IMAGE' },
        })),
      })),
    },
  },
}))

vi.mock('../src/modules/access/access.service.js', () => ({
  visibleAuthor: vi.fn(() => ({ isPrivate: false })),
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

  it('[006-AC3][006-AC4] при отказе не создаёт даже часть поста', async () => {
    vi.clearAllMocks()
    for (const mediaIds of [
      [],
      ['a', 'a'],
      ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11'],
    ]) {
      expect(await createPost('author', { mediaIds, caption: '' })).toBe('VALIDATION')
    }
    vi.mocked(checkMedia).mockResolvedValueOnce('FORBIDDEN')
    expect(await createPost('author', { mediaIds: ['a', 'foreign', 'b'], caption: '' })).toBe(
      'FORBIDDEN',
    )
    expect(prisma.post.create).not.toHaveBeenCalled()
  })
  it.todo(
    '[006-AC1][006-AC2] фото и видео с подписью и без неё, смешанные наборы из 2 и 10 элементов после повторного чтения',
  )
  it.todo(
    '[006-AC3][006-AC4] 0, 11 файлов и невалидная середина карусели дают отказ без поста и связей',
  )
  describe('PATCH /posts/:postId', () => {
    const postId = '00000000-0000-4000-8000-000000000006'
    const path = '/posts/' + postId
    const app = express()
    app.use(express.json())
    app.use((_request, response, next) => {
      response.locals.userId = 'viewer'
      next()
    })
    app.use(postsRouter)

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
  it.todo('[006-AC6] 007 отклоняет комментарии и ответы при отключении обсуждения')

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
    const posts = []
    const date = new Date('2026-01-01T12:00:00Z')

    for (let i = 30; i >= 10; i--) {
      posts.push({
        id: 'post-' + i,
        authorId: 'owner',
        createdAt: date,
        archivedAt: date,
        caption: '',
        hideLikes: false,
        commentsDisabled: false,
        media: [{ mediaId: 'video', media: { kind: 'VIDEO' } }],
        _count: { media: 2 },
      })
    }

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

  it.todo(
    '[006-AC9][006-AC10] пост исчезает для зрителя даже по ссылке, после восстановления у разрешённых зрителей совпадают дата, лайки и комментарии',
  )
  it.todo(
    '[006-AC11] удаление активного и архивного постов закрывает карточку и файл по старым адресам',
  )
})
