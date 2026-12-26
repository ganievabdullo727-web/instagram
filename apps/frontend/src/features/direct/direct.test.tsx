import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import type { Conversation, Message } from '@instagram/shared'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import DirectView from './DirectView'
import {
  getConversationById,
  getConversationsPage,
  getMessagesPage,
  openSnapshot,
  readMessages,
  sendMessage,
} from './direct.api'
import { getNotes, saveNote } from './notes.api'
import { getSharedPost } from './shared.api'
import { listenEvents, socket } from '@/features/notifications/live-events'

// Як объект барои ҳама рендерҳо, мисли Next.js.
const router = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }))
vi.mock('./direct.api')
vi.mock('./notes.api')
vi.mock('./shared.api')
vi.mock('@/features/notifications/live-events', () => ({
  listenEvents: vi.fn(),
  socket: { on: vi.fn(), off: vi.fn(), volatile: { emit: vi.fn() } },
}))
vi.mock('next/navigation', () => ({ useRouter: () => router }))

const partner = { id: 'boris', username: 'boris', fullName: 'Борис', avatarId: null }
const user = { ...partner, id: 'anna', username: 'anna', fullName: 'Анна' }
const conversation: Conversation = {
  id: 'chat',
  title: null,
  members: [],
  isAdmin: false,
  user: partner,
  lastMessage: null,
  unreadCount: 0,
  online: false,
  canSend: true,
}

function message(id: string, senderId: string, readAt: string | null = null): Message {
  return {
    id,
    conversationId: 'chat',
    senderId,
    text: 'Текст ' + id,
    mediaId: null,
    mediaKind: null,
    postId: null,
    reelId: null,
    storyId: null,
    replyTo: null,
    forwarded: false,
    openAt: null,
    locked: false,
    snapshot: null,
    createdAt: '2026-01-01T10:00:00.000Z',
    readAt,
    reactions: [],
  }
}

function open(items: Message[], changes: Partial<Conversation> = {}) {
  const chat = { ...conversation, ...changes }
  const messages = { items, nextCursor: null }
  const page = { items: [chat], nextCursor: null, unreadCount: 0 }
  vi.mocked(getMessagesPage).mockResolvedValue(messages)
  vi.mocked(getConversationsPage).mockResolvedValue(page)
  vi.mocked(getConversationById).mockResolvedValue(chat)
  render(
    <DirectView
      user={user as never}
      initialPage={page}
      conversation={chat}
      initialMessages={messages}
    />,
  )
}

function setVisibility(state: 'visible' | 'hidden') {
  Object.defineProperty(document, 'visibilityState', { value: state, configurable: true })
  document.dispatchEvent(new Event('visibilitychange'))
}

beforeEach(() => {
  vi.mocked(getNotes).mockResolvedValue({ own: null, items: [] })
  vi.mocked(getSharedPost).mockResolvedValue('SERVER_ERROR')
  Element.prototype.scrollTo = vi.fn()
  vi.mocked(listenEvents).mockReturnValue(() => {})
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  setVisibility('visible')
  vi.resetAllMocks()
})

test('[011-AC13][011-AC14] скрытая вкладка не отмечает сообщение прочитанным', async () => {
  setVisibility('hidden')
  open([message('a', 'boris')])
  expect(await screen.findByText('Текст a')).toBeTruthy()
  await waitFor(() => expect(getMessagesPage).toHaveBeenCalled())
  expect(readMessages).not.toHaveBeenCalled()

  act(() => setVisibility('visible'))
  await waitFor(() => expect(readMessages).toHaveBeenCalledWith('chat'))
})

test('[011-AC14] «Просмотрено» стоит только у прочитанного моего сообщения', async () => {
  open([message('b', 'anna'), message('a', 'anna', '2026-01-01T10:01:00.000Z')])
  const seen = await screen.findByText('Просмотрено')
  expect(seen.previousElementSibling?.textContent).toContain('Текст a')
  expect(screen.getAllByText('Просмотрено')).toHaveLength(1)
})

test('[011-AC7] запрет во время открытого чата закрывает ввод, история остаётся', async () => {
  open([message('a', 'anna')])
  vi.mocked(sendMessage).mockResolvedValue('CHAT_BLOCKED')
  const input = await screen.findByRole('textbox', { name: 'Сообщение' })
  fireEvent.change(input, { target: { value: 'Привет' } })
  fireEvent.click(screen.getByRole('button', { name: 'Отправить' }))
  expect(await screen.findByText('Вы не можете отправлять сообщения в этом чате.')).toBeTruthy()
  expect(screen.queryByRole('textbox', { name: 'Сообщение' })).toBeNull()
  expect(screen.getByText('Текст a')).toBeTruthy()
})

test('[011-AC10] отказ сервера сохраняет введённый текст', async () => {
  open([])
  vi.mocked(sendMessage).mockResolvedValue('SERVER_ERROR')
  const input = await screen.findByRole<HTMLTextAreaElement>('textbox', { name: 'Сообщение' })
  fireEvent.change(input, { target: { value: 'Важное' } })
  fireEvent.keyDown(input, { key: 'Enter' })
  fireEvent.keyDown(input, { key: 'Enter' })
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(input.value).toBe('Важное')
  expect(sendMessage).toHaveBeenCalledTimes(1)
})

test('[011-AC16] «печатает…» исчезает раньше 5 секунд', async () => {
  open([])
  await screen.findByText('Напишите первое сообщение.')
  vi.useFakeTimers()
  const call = vi.mocked(socket.on).mock.calls.find((el) => (el[0] as string) === 'typing')
  const handleTyping = call?.[1] as unknown as (event: object) => void
  act(() => handleTyping({ conversationId: 'other', userId: 'boris' }))
  expect(screen.queryByText('boris печатает…')).toBeNull()
  act(() => handleTyping({ conversationId: 'chat', userId: 'boris' }))
  expect(screen.getByText('boris печатает…')).toBeTruthy()
  act(() => vi.advanceTimersByTime(4_000))
  expect(screen.queryByText('boris печатает…')).toBeNull()
})

test('[006-AC12][011-AC1] пересланный пост показан карточкой с автором и обложкой', async () => {
  vi.mocked(getSharedPost).mockResolvedValue({
    id: 'post',
    author: { ...partner, id: 'max', username: 'max.code' },
    caption: 'Закат',
    media: [{ mediaId: 'cover', kind: 'IMAGE' }],
  } as never)
  open([{ ...message('a', 'boris'), text: '', postId: 'post' }])
  const link = await screen.findByRole('link', { name: 'Публикация max.code' })
  expect(link.getAttribute('href')).toBe('/p/post')
  expect(link.querySelector('img')?.getAttribute('src')).toBe('/api/media/cover')
  expect(link.textContent).toContain('Закат')
})

test('[006-AC12][011-AC3] без доступа к посту нет ссылки, автора и обложки', async () => {
  vi.mocked(getSharedPost).mockResolvedValue('NOT_FOUND')
  open([{ ...message('a', 'boris'), text: '', postId: 'post' }])
  expect(await screen.findByText('Публикация недоступна.')).toBeTruthy()
  expect(screen.queryByRole('link', { name: /^Публикация/ })).toBeNull()
})

test('[011-AC12] запоздавший ответ не возвращает «В сети» после выхода собеседника', async () => {
  open([], { online: true })
  await screen.findByText('Напишите первое сообщение.')
  await waitFor(() => expect(getConversationById).toHaveBeenCalled())
  // Чат маълумотро аз нав мехонад: ҷавоб пеш аз баромадани ҳамсӯҳбат тайёр шуд, баъди сигнал мерасад.
  let answer: (value: Conversation) => void = () => {}
  vi.mocked(getConversationById).mockImplementationOnce(
    () => new Promise((resolve) => (answer = resolve)),
  )
  const calls = vi.mocked(getConversationById).mock.calls.length
  const refresh = vi.mocked(listenEvents).mock.calls.at(-1)?.[0]
  act(() => refresh?.())
  await waitFor(() => expect(getConversationById).toHaveBeenCalledTimes(calls + 1))
  vi.mocked(getConversationById).mockResolvedValue({ ...conversation, online: false })
  for (const el of vi.mocked(socket.on).mock.calls) {
    if ((el[0] as string) !== 'presence') continue
    const handlePresence = el[1] as unknown as (event: object) => void
    act(() => handlePresence({ userId: 'boris', online: false }))
  }
  await act(async () => answer({ ...conversation, online: true }))
  expect(screen.queryByText(/В сети/)).toBeNull()
})

test('[011] отказ сохраняет текст заметки, успех показывает её над чатами', async () => {
  open([])
  fireEvent.click(await screen.findByRole('button', { name: 'Добавить заметку' }))
  const input = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Текст заметки' })
  const share = screen.getByRole<HTMLButtonElement>('button', { name: 'Поделиться' })
  expect(share.disabled).toBe(true)
  fireEvent.change(input, { target: { value: 'Утро в горах' } })
  vi.mocked(saveNote).mockResolvedValueOnce('SERVER_ERROR')
  fireEvent.click(share)
  expect((await screen.findByRole('alert')).textContent).toContain('Что-то пошло не так')
  expect(input.value).toBe('Утро в горах')

  const expiresAt = new Date(Date.now() + 60_000).toISOString()
  vi.mocked(saveNote).mockResolvedValueOnce({
    user: partner,
    text: 'Утро в горах',
    track: 'rain',
    expiresAt,
  })
  fireEvent.click(share)
  const mine = await screen.findByRole('button', { name: 'Изменить заметку' })
  expect(mine.textContent).toContain('Утро в горах')
  expect(mine.textContent).toContain('Дождь за окном')
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('[011] снимок открывает только получатель, отправитель видит статус', async () => {
  URL.createObjectURL = vi.fn(() => 'blob:snapshot')
  URL.revokeObjectURL = vi.fn()
  const snapshot = { text: '', mediaId: 'photo', mediaKind: 'IMAGE' as const }
  open([
    { ...message('c', 'boris'), text: '', snapshot: 'VIEWED' },
    { ...message('b', 'anna'), ...snapshot, snapshot: 'NEW' },
    { ...message('a', 'boris'), ...snapshot, snapshot: 'NEW' },
  ])
  vi.mocked(openSnapshot).mockResolvedValue(new Blob(['x']))
  expect(await screen.findByText('Снимок отправлен')).toBeTruthy()
  expect(screen.getByText('Снимок открыт')).toBeTruthy()
  expect(screen.queryByRole('img', { name: 'Фото, открыть' })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Открыть снимок' }))
  const image = await screen.findByRole('img', { name: 'Моментальный снимок' })
  expect(image.getAttribute('src')).toBe('blob:snapshot')
  expect(openSnapshot).toHaveBeenCalledWith('a', 'photo')
})
