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
export type SendMessageInput = { text?: string; mediaId?: string; postId?: string }

// Короткая заметка над списком чатов. Живёт 24 часа, видна взаимным подпискам.
export type Note = { user: UserCard; text: string; expiresAt: string }
export type NoteList = { own: Note | null; items: Note[] }
