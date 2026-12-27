import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Post } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import PostCard from '@/features/posts/PostCard'
import FeedList from './FeedList'
import { createComment, deleteComment, getCommentsPage, getRepliesPage } from './comments.api'
import { getFeedPage, getPostLikesPage, togglePostLike } from './feed.api'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn() }) }))
vi.mock('./comments.api')
vi.mock('./feed.api', () => ({
  togglePostLike: vi.fn(),
  getPostLikesPage: vi.fn(),
  getFeedPage: vi.fn(),
}))

const post: Post = {
  id: 'post',
  author: { id: 'owner', fullName: 'Автор', username: 'owner', avatarId: null },
  media: [{ mediaId: 'photo', kind: 'IMAGE' }],
  caption: 'Кадр',
  createdAt: '2026-01-01T00:00:00Z',
  liked: false,
  likeCount: 2,
  saved: false,
  commentCount: 0,
  commentsDisabled: false,
  hideLikes: false,
  archived: false,
}

afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

test('[007-AC4][007-AC5][007-AC11] повтор после ошибки, снятие и потеря доступа', async () => {
  vi.mocked(togglePostLike)
    .mockResolvedValueOnce('SERVER_ERROR')
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce(undefined)
    .mockResolvedValueOnce('NOT_FOUND')
  render(<PostCard post={post} single={false} />)
  const like = screen.getByRole('button', { name: 'Нравится' })
  fireEvent.click(like)
  await screen.findByRole('alert')
  expect(like.getAttribute('aria-pressed')).toBe('false')
  fireEvent.click(like)
  await screen.findByRole('button', { name: 'Больше не нравится' })
  expect(screen.getByRole('button', { name: 'Отметки «Нравится»' }).textContent).toBe('3')
  fireEvent.click(like)
  await screen.findByRole('button', { name: 'Нравится' })
  expect(togglePostLike).toHaveBeenLastCalledWith('post', true)
  fireEvent.click(like)
  await waitFor(() => expect(screen.queryByRole('article')).toBeNull())
  expect(screen.queryByText('Кадр')).toBeNull()
})

test('[007-AC15] после запрета имена не видны, скрытый счётчик не открывает список', async () => {
  vi.mocked(getPostLikesPage)
    .mockResolvedValueOnce({
      items: [{ ...post.author, username: 'reader' }],
      nextCursor: 'second',
    })
    .mockResolvedValueOnce('FORBIDDEN')
  render(<PostCard post={post} single={false} />)
  fireEvent.click(screen.getByRole('button', { name: 'Отметки «Нравится»' }))
  await screen.findByText('reader')
  fireEvent.click(screen.getByRole('button', { name: 'Показать ещё' }))
  await screen.findByRole('alert')
  expect(screen.queryByText('reader')).toBeNull()
  expect(screen.queryByRole('button', { name: 'Отметки «Нравится»' })).toBeNull()
})

test('[007-AC6][007-AC9] ошибка сохраняет черновик, запрет скрывает обсуждение', async () => {
  vi.mocked(createComment)
    .mockResolvedValueOnce('SERVER_ERROR')
    .mockResolvedValueOnce('COMMENTS_DISABLED')
  render(
    <PostCard
      post={post}
      single
      userId="viewer"
      initialComments={{ items: [], nextCursor: null }}
    />,
  )
  const input = screen.getByRole('textbox', { name: 'Добавьте комментарий' })
  fireEvent.change(input, { target: { value: 'Черновик' } })
  const send = screen.getByRole('button', { name: 'Опубликовать' })
  fireEvent.click(send)
  await screen.findByRole('alert')
  expect(screen.getByDisplayValue('Черновик')).toBeTruthy()
  fireEvent.click(send)
  await waitFor(() => expect(screen.queryByRole('textbox')).toBeNull())
  expect(createComment).toHaveBeenCalledTimes(2)
})

test('[007-AC6][007-AC7][007-AC12] если исчез только родитель, пост и черновик ответа остаются', async () => {
  vi.mocked(createComment).mockResolvedValueOnce('NOT_FOUND')
  vi.mocked(getCommentsPage).mockResolvedValueOnce({ items: [], nextCursor: null })
  const comment = {
    id: 'c',
    parentId: null,
    author: post.author,
    postId: post.id,
    reelId: null,
    createdAt: post.createdAt,
    liked: false,
    likeCount: 0,
    replyCount: 0,
    text: 'Старый текст',
  }
  render(
    <PostCard
      post={post}
      single
      userId="viewer"
      initialComments={{ items: [comment], nextCursor: null }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Ответить' }))
  fireEvent.change(screen.getByRole('textbox', { name: 'Ваш ответ' }), {
    target: { value: 'Моя мысль' },
  })
  fireEvent.click(screen.getAllByRole('button', { name: 'Опубликовать' })[0])
  await screen.findByRole('alert')
  expect(screen.getByRole('article')).toBeTruthy()
  await waitFor(() => expect(screen.queryByText('Старый текст', { exact: false })).toBeNull())
  expect(screen.getByDisplayValue('Моя мысль')).toBeTruthy()
})

test('[007-AC7] Escape во время удаления сохраняет подтверждение и позволяет повторить', async () => {
  vi.mocked(deleteComment).mockResolvedValueOnce('SERVER_ERROR').mockResolvedValueOnce(undefined)
  const comment = {
    id: 'c',
    parentId: null,
    author: post.author,
    postId: post.id,
    reelId: null,
    createdAt: post.createdAt,
    liked: false,
    likeCount: 0,
    replyCount: 0,
    text: 'Старый текст',
  }
  render(
    <PostCard
      post={{ ...post, commentCount: 1 }}
      single
      userId={comment.author.id}
      initialComments={{ items: [comment], nextCursor: null }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Удалить комментарий' }))
  const dialog = await screen.findByRole('alertdialog')
  expect(deleteComment).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  fireEvent.keyDown(dialog, { key: 'Escape' })
  expect((await screen.findByRole('alert')).textContent).toBe(errorMessages.SERVER_ERROR)
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(screen.queryByText(comment.text, { exact: false })).toBeNull()
  expect(deleteComment).toHaveBeenCalledTimes(2)
})

test('[007-AC7] обновление того же поста убирает удалённый ответ и комментарий', async () => {
  const comment = {
    id: 'c',
    parentId: null,
    author: post.author,
    postId: post.id,
    reelId: null,
    createdAt: post.createdAt,
    liked: false,
    likeCount: 0,
    replyCount: 0,
    text: 'Удалённый текст',
  }
  const reply = { ...comment, id: 'reply', parentId: comment.id, text: 'Ответ читателя' }
  vi.mocked(getRepliesPage).mockResolvedValueOnce({ items: [reply], nextCursor: null })
  const { rerender } = render(
    <PostCard
      post={{ ...post, commentCount: 2 }}
      single
      userId="viewer"
      initialComments={{ items: [{ ...comment, replyCount: 1 }], nextCursor: null }}
    />,
  )
  fireEvent.click(screen.getByRole('button', { name: 'Показать ответы' }))
  expect(await screen.findByText(reply.text, { exact: false })).toBeTruthy()
  fireEvent.change(screen.getByRole('textbox'), { target: { value: 'Черновик' } })
  rerender(
    <PostCard
      post={{ ...post, commentCount: 1 }}
      single
      userId="viewer"
      initialComments={{ items: [comment], nextCursor: null }}
    />,
  )
  expect(screen.queryByText(reply.text, { exact: false })).toBeNull()
  expect(screen.getByText(comment.text, { exact: false })).toBeTruthy()
  rerender(
    <PostCard
      post={post}
      single
      userId="viewer"
      initialComments={{ items: [], nextCursor: null }}
    />,
  )
  expect(screen.queryByText(comment.text, { exact: false })).toBeNull()
  expect(screen.getByText('Пока нет комментариев.')).toBeTruthy()
  expect(screen.getByDisplayValue('Черновик')).toBeTruthy()
})

test('[007-AC2] после обновления ленты недоступный пост исчезает без перезагрузки', async () => {
  const page = { items: [post], nextCursor: null }
  vi.mocked(getFeedPage).mockResolvedValueOnce(page)
  const { rerender } = render(<FeedList userId="viewer" initialPage={null} />)
  fireEvent.click(screen.getByRole('button', { name: 'Повторить' }))
  expect(await screen.findByText(post.caption)).toBeTruthy()
  rerender(<FeedList userId="viewer" initialPage={{ items: [], nextCursor: null }} />)
  expect(screen.queryByText(post.caption)).toBeNull()
  expect(screen.getByText('Пока нет публикаций')).toBeTruthy()
  rerender(<FeedList userId="viewer" initialPage={null} />)
  expect(screen.queryByText(post.caption)).toBeNull()
  expect(screen.getByRole('alert').textContent).toBe(errorMessages.SERVER_ERROR)
  expect(screen.queryByText('Пока нет публикаций')).toBeNull()
})

test('[007-AC1][007-AC2] повтор первой страницы отличает ошибку от пустой ленты', async () => {
  vi.mocked(getFeedPage)
    .mockResolvedValueOnce(null)
    .mockResolvedValueOnce({ items: [], nextCursor: null })
  render(<FeedList userId="viewer" initialPage={null} />)
  const retry = screen.getByRole('button', { name: 'Повторить' })
  expect(screen.queryByText('Пока нет публикаций')).toBeNull()
  fireEvent.click(retry)
  await screen.findByRole('button', { name: 'Повторить' })
  expect(screen.getByRole('alert')).toBeTruthy()
  fireEvent.click(retry)
  await screen.findByText('Пока нет публикаций')
  expect(screen.queryByRole('alert')).toBeNull()
  expect(screen.queryByRole('article')).toBeNull()
  expect(getFeedPage).toHaveBeenCalledTimes(2)
})

for (const kind of ['IMAGE', 'VIDEO'] as const) {
  test('[007-AC4][007-AC14] два нажатия на ' + kind + ' только ставят лайк', async () => {
    vi.mocked(togglePostLike).mockResolvedValue(undefined)
    // Видео дар лента намоён буданашро месанҷад, jsdom ин API-ро надорад.
    vi.stubGlobal(
      'IntersectionObserver',
      vi.fn(function () {
        return { observe: vi.fn(), disconnect: vi.fn() }
      }),
    )
    const media = [{ mediaId: 'file', kind }]
    render(<PostCard post={{ ...post, media }} single={false} />)
    const file =
      kind === 'IMAGE' ? screen.getByRole('img', { name: 'Кадр' }) : screen.getByLabelText('Кадр')
    const tap = { button: 0, pointerId: 2, isPrimary: true, pointerType: 'touch', clientX: 20 }
    const swipe = { ...tap, pointerId: 1 }
    fireEvent.pointerDown(file, swipe)
    fireEvent.pointerUp(file, { ...swipe, clientX: 90 })
    fireEvent.pointerDown(file, tap)
    fireEvent.pointerUp(file, tap)
    expect(togglePostLike).not.toHaveBeenCalled()
    fireEvent.pointerDown(file, tap)
    fireEvent.pointerCancel(file, tap)
    fireEvent.pointerDown(file, tap)
    fireEvent.pointerUp(file, tap)
    expect(togglePostLike).not.toHaveBeenCalled()
    const second = { ...tap, pointerId: 3 }
    fireEvent.pointerDown(file, second)
    fireEvent.pointerUp(file, second)
    await screen.findByRole('button', { name: 'Больше не нравится' })
    expect(togglePostLike).toHaveBeenCalledWith(post.id, false)
    for (const el of [tap, second]) {
      fireEvent.pointerDown(file, el)
      fireEvent.pointerUp(file, el)
    }
    expect(togglePostLike).toHaveBeenCalledTimes(1)
    expect(screen.getByRole('button', { name: 'Отметки «Нравится»' }).textContent).toBe('3')
  })
}

test('[007-AC14] нажатия на разные фото и перелистывание не ставят лайк', () => {
  const media = [
    { mediaId: 'first', kind: 'IMAGE' as const },
    { mediaId: 'second', kind: 'IMAGE' as const },
  ]
  render(<PostCard post={{ ...post, media }} single={false} />)
  const files = screen.getAllByRole('img', { name: 'Кадр' })
  const tap = { button: 0, pointerId: 1, isPrimary: true }
  for (const el of files) {
    fireEvent.pointerDown(el, tap)
    fireEvent.pointerUp(el, tap)
  }
  fireEvent.click(screen.getByRole('button', { name: 'Следующий файл' }))
  fireEvent.pointerDown(files[1], tap)
  fireEvent.pointerUp(files[1], tap)
  expect(togglePostLike).not.toHaveBeenCalled()
})
