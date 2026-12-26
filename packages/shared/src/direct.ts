// 011 · Dev 3 · Daler
import type { UserCard } from './access.js'

export type Message = {
  id: string
  conversationId: string
  senderId: string
  text: string
  mediaId: string | null
  mediaKind: 'IMAGE' | 'AUDIO' | null
  postId: string | null
  // Моментальный снимок: собеседник открывает его один раз, потом файл удаляется.
  snapshot?: 'NEW' | 'VIEWED' | null
  createdAt: string
  readAt: string | null
  reactions: { userId: string; emoji: string }[]
}

export type MessagePage = { items: Message[]; nextCursor: string | null }

export type Conversation = {
  id: string
  // Второй участник, не я.
  user: UserCard
  lastMessage: Message | null
  unreadCount: number
  online: boolean
  // false — вместо поля ввода показать причину, 011-AC7.
  canSend: boolean
}

// unreadCount — сколько всего диалогов с непрочитанными, 011-AC17. Сервер отдаёт его всегда.
// Поле необязательно, чтобы не ломать готовые вызовы 006.
export type ConversationPage = {
  items: Conversation[]
  nextCursor: string | null
  unreadCount?: number
}

// Сигналы Socket.IO без записи в базу, 011-AC12 и 011-AC16.
export type PresenceEvent = { userId: string; online: boolean }
export type TypingEvent = { conversationId: string; userId: string }

// Хотя бы одно поле должно быть заполнено.
// snapshot — только вместе с фото.
export type SendMessageInput = {
  text?: string
  mediaId?: string
  postId?: string
  snapshot?: boolean
}

// Короткая заметка над списком чатов. Живёт 24 часа, видна взаимным подпискам.
export type NoteTrack = 'morning' | 'neon' | 'rain' | 'drive' | 'dream' | 'party'
export type NoteInput = { text: string; track: NoteTrack | null }
export type Note = NoteInput & { user: UserCard; expiresAt: string }
export type NoteList = { own: Note | null; items: Note[] }
export type MentionEvent = { username: string }
