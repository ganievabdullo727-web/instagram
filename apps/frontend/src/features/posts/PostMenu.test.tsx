import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import type { Post } from '@instagram/shared'
import { getConversationsPage, openConversation, sendMessage } from '@/features/direct/direct.api'
import { errorMessages } from '@/lib/error-messages'
import { searchUsers } from '@/features/search/search.api'
import { deletePost, togglePostArchive } from './posts.api'
import PostMenu from './PostMenu'
import PostCard from './PostCard'

vi.mock('next/navigation', () => ({ useRouter: () => ({ refresh: vi.fn(), replace: vi.fn() }) }))
vi.mock('./posts.api', () => ({ deletePost: vi.fn(), togglePostArchive: vi.fn() }))

vi.mock('./DialogEditCaption', () => ({ default: () => null }))
vi.mock('@/features/direct/direct.api', () => ({
  getConversationsPage: vi.fn(),
  openConversation: vi.fn(),
  sendMessage: vi.fn(),
}))
vi.mock('@/features/search/search.api', () => ({ searchUsers: vi.fn() }))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
  vi.unstubAllGlobals()
})

const post: Post = {
  id: 'post',
  author: { id: 'owner', username: 'demo', fullName: 'Автор', avatarId: null },
  caption: '',
  createdAt: '2026-01-01T10:00:00.000Z',
  media: [{ mediaId: 'photo', kind: 'IMAGE' }],
  liked: false,
  saved: false,
  likeCount: 1,
  commentCount: 2,
  commentsDisabled: false,
  hideLikes: false,
  archived: false,
}

const chat = {
  title: null,
  members: [],
  isAdmin: false,
  lastMessage: null,
  canSend: true,
  unreadCount: 0,
  online: false,
}

test('[006-AC10] дата поста следует языку страницы и часовому поясу устройства', () => {
  const lang = document.documentElement.lang
  document.documentElement.lang = 'en'
  try {
    render(<PostCard post={post} single />)
    const date = screen.getByText(new Date(post.createdAt).toLocaleString('en'))
    expect(date.getAttribute('datetime')).toBe(post.createdAt)
    expect(screen.queryByRole('group', { name: 'Выбор файла' })).toBeNull()
  } finally {
    document.documentElement.lang = lang
  }
})

test('[006-AC2] в карусели есть все файлы в порядке публикации', () => {
  render(
    <PostCard
      post={{ ...post, media: [...post.media, { mediaId: 'second', kind: 'IMAGE' }] }}
      single
    />,
  )
  const images = screen.getAllByRole('img')
  expect(images.map((el) => el.getAttribute('src'))).toEqual([
    '/api/media/photo',
    '/api/media/second',
  ])
  expect(screen.getByRole('button', { name: 'Следующий файл' })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Файл 1 из 2', current: true })).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Файл 2 из 2', current: false })).toBeTruthy()
  expect(screen.queryByText('1 / 2')).toBeNull()
})

test('[006-AC2] стрелки есть только у видимого файла карусели', () => {
  const media: Post['media'] = [
    ...post.media,
    { mediaId: 'second', kind: 'IMAGE' },
    { mediaId: 'third', kind: 'IMAGE' },
  ]
  render(<PostCard post={{ ...post, media }} single />)
  expect(screen.getAllByRole('button', { name: 'Следующий файл' })).toHaveLength(1)
  expect(screen.queryByRole('button', { name: 'Предыдущий файл' })).toBeNull()
})

test('[006-AC6] при ошибке меню автора остаётся открытым для повторной попытки', async () => {
  const save = vi.fn().mockResolvedValueOnce('SERVER_ERROR').mockResolvedValueOnce(undefined)
  render(<PostMenu post={post} onSave={save} onShare={vi.fn()} />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(screen.getByRole('button', { name: 'Выключить комментарии' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(screen.getByRole('dialog')).toBeTruthy()
  expect(save).toHaveBeenCalledWith({ commentsDisabled: true })
  fireEvent.click(screen.getByRole('button', { name: 'Выключить комментарии' }))
  await screen.findAllByRole('button', { name: 'Меню публикации' })
  expect(screen.queryByRole('dialog')).toBeNull()
  expect(save).toHaveBeenCalledTimes(2)
})

test('[006-AC12] зритель может скопировать ссылку при недоступном Direct', async () => {
  vi.mocked(getConversationsPage).mockResolvedValueOnce(null)
  render(<PostCard post={post} single />)
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  expect((await screen.findByRole('alert')).textContent).toBe(errorMessages.SERVER_ERROR)
  expect(screen.getByRole('button', { name: 'Копировать ссылку' })).toBeTruthy()
})

test('[006-AC12] при запрете копирования видна ссылка, повтор закрывает окно после успеха', async () => {
  const writeText = vi.fn().mockRejectedValueOnce(new Error()).mockResolvedValueOnce(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  vi.mocked(getConversationsPage).mockResolvedValue(null)
  render(<PostCard post={post} single />)
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  const copy = screen.getByRole('button', { name: 'Копировать ссылку' })
  fireEvent.click(copy)
  const link = await screen.findByRole('textbox', { name: 'Ссылка на публикацию' })
  expect(link.getAttribute('value')).toBe(window.location.origin + '/p/' + post.id)
  expect(link.hasAttribute('readonly')).toBe(true)
  fireEvent.click(copy)
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(writeText).toHaveBeenCalledTimes(2)
})

test('[006-AC12] без буфера обмена команда автора показывает ссылку на пост', async () => {
  vi.stubGlobal('navigator', { clipboard: undefined })
  vi.mocked(getConversationsPage).mockResolvedValue(null)
  render(<PostCard post={post} single isOwner />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(screen.getByRole('button', { name: 'Копировать ссылку' }))
  const link = await screen.findByRole('textbox', { name: 'Ссылка на публикацию' })
  expect(link.getAttribute('value')).toBe(window.location.origin + '/p/' + post.id)
})

test('[006-AC9][006-AC10] для архивной записи меню предлагает восстановление', async () => {
  vi.mocked(togglePostArchive).mockResolvedValueOnce('SERVER_ERROR')
  render(<PostCard post={{ ...post, archived: true }} single isOwner />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(screen.getByRole('button', { name: 'Восстановить' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(togglePostArchive).toHaveBeenCalledWith(post.id, true)
  expect(screen.getByRole('button', { name: 'Восстановить' })).toBeTruthy()
})

test('[006-AC11] удаление требует подтверждения и при отказе оставляет окно открытым', async () => {
  vi.mocked(deletePost).mockResolvedValueOnce('SERVER_ERROR')
  render(<PostCard post={post} single isOwner />)
  fireEvent.click(screen.getAllByRole('button', { name: 'Меню публикации' })[1])
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect(screen.getByRole('alertdialog')).toBeTruthy()
  expect(deletePost).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Удалить' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(deletePost).toHaveBeenCalledWith(post.id)
  expect(screen.getByRole('alertdialog')).toBeTruthy()
})

test('[006-AC12] передаёт в Direct только ID поста и сообщает об отказе', async () => {
  const user = { id: 'reader', username: 'reader', fullName: 'Читатель', avatarId: null }
  vi.mocked(getConversationsPage).mockResolvedValueOnce({
    items: [{ ...chat, id: 'chat', user }],
    nextCursor: null,
  })
  vi.mocked(sendMessage).mockResolvedValueOnce('CHAT_BLOCKED')
  render(<PostCard post={post} single />)
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  fireEvent.click(await screen.findByRole('button', { name: 'reader' }))
  expect(sendMessage).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  expect((await screen.findByRole('alert')).textContent).toContain('Написать')
  expect(sendMessage).toHaveBeenCalledWith('chat', { postId: post.id })
  expect(sendMessage).toHaveBeenCalledTimes(1)
  vi.mocked(searchUsers).mockResolvedValueOnce([])
  fireEvent.change(screen.getByRole('textbox', { name: 'Поиск' }), { target: { value: 'abc' } })
  expect(await screen.findByText('Никого не найдено.')).toBeTruthy()
  expect(searchUsers).toHaveBeenCalledWith('abc', 'preview')
  expect(screen.queryByRole('button', { name: 'Отправить' })).toBeNull()
})

test('[006-AC12] поиск получателя не предлагает отправить пост самому себе', async () => {
  vi.mocked(getConversationsPage).mockResolvedValueOnce({ items: [], nextCursor: null })
  vi.mocked(searchUsers).mockResolvedValueOnce([post.author])
  render(<PostCard post={post} single={false} userId={post.author.id} />)
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  await screen.findByText('Пока нет диалогов.')
  fireEvent.change(screen.getByRole('textbox', { name: 'Поиск' }), {
    target: { value: post.author.username },
  })
  expect(await screen.findByText('Никого не найдено.')).toBeTruthy()
  expect(screen.queryByRole('button', { name: post.author.username })).toBeNull()
})

test('[006-AC12] повтор после отказа отправляет пост в уже открытый чат без двойного клика', async () => {
  const user = { id: 'reader', username: 'reader', fullName: 'Читатель', avatarId: null }
  vi.mocked(getConversationsPage).mockResolvedValueOnce({ items: [], nextCursor: null })
  vi.mocked(searchUsers).mockResolvedValueOnce([user])
  vi.mocked(openConversation).mockResolvedValueOnce({
    ...chat,
    id: 'opened',
    user,
  })
  vi.mocked(sendMessage).mockResolvedValueOnce('SERVER_ERROR').mockResolvedValueOnce({
    id: 'message',
    senderId: 'owner',
    conversationId: 'opened',
    text: '',
    mediaId: null,
    mediaKind: null,
    postId: post.id,
    reelId: null,
    storyId: null,
    replyTo: null,
    forwarded: false,
    openAt: null,
    locked: false,
    snapshot: null,
    createdAt: post.createdAt,
    readAt: null,
    reactions: [],
  })
  render(<PostCard post={post} single />)
  fireEvent.click(screen.getByRole('button', { name: 'Поделиться' }))
  await screen.findByText('Пока нет диалогов.')
  fireEvent.change(screen.getByRole('textbox', { name: 'Поиск' }), { target: { value: 'reader' } })
  fireEvent.click(await screen.findByRole('button', { name: 'reader' }))
  const send = screen.getByRole('button', { name: 'Отправить' })
  fireEvent.click(send)
  fireEvent.click(send)
  await screen.findByRole('alert')
  expect(sendMessage).toHaveBeenCalledTimes(1)
  fireEvent.click(send)
  await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(openConversation).toHaveBeenCalledTimes(1)
  expect(openConversation).toHaveBeenCalledWith({ userId: user.id })
  expect(sendMessage).toHaveBeenCalledTimes(2)
  expect(sendMessage).toHaveBeenLastCalledWith('opened', { postId: post.id })
})
