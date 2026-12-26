import type { UserCard } from './access.js'

// Паёме, ки ба он ҷавоб навиштанд. Матнаш кӯтоҳ дар болои ҷавоб меистад.
export type MessageQuote = {
  id: string
  senderId: string
  text: string
  mediaKind: 'IMAGE' | 'AUDIO' | null
}

export type Message = {
  id: string
  conversationId: string
  senderId: string
  text: string
  mediaId: string | null
  mediaKind: 'IMAGE' | 'AUDIO' | null
  postId: string | null
  reelId: string | null
  storyId: string | null
  replyTo: MessageQuote | null
  forwarded: boolean
  // Капсулаи вақт: кай кушода мешавад. locked — ҳоло барои ман пӯшида аст.
  openAt: string | null
  locked: boolean
  // Снимки якдафъаина: як бор мекушоянд, баъд файл нест мешавад.
  snapshot: 'NEW' | 'VIEWED' | null
  createdAt: string
  readAt: string | null
  reactions: { userId: string; emoji: string }[]
}

export type MessagePage = { items: Message[]; nextCursor: string | null }

export type Conversation = {
  id: string
  // Номи гурӯҳ. null — чати дукаса.
  title: string | null
  // Дар чати дукаса — ҳамсӯҳбат. Дар гурӯҳ username номи гурӯҳ аст.
  user: UserCard
  // Аъзоёни гурӯҳ. Дар чати дукаса холӣ.
  members: UserCard[]
  isAdmin: boolean
  lastMessage: Message | null
  unreadCount: number
  online: boolean
  // false — ба ҷои майдони навиштан сабабро нишон медиҳем.
  canSend: boolean
}

// unreadCount — дар чанд чат паёми нахонда ҳаст.
export type ConversationPage = {
  items: Conversation[]
  nextCursor: string | null
  unreadCount?: number
}

// Инҳо танҳо сигнал ҳастанд, дар база навишта намешаванд.
export type PresenceEvent = { userId: string; online: boolean }
export type TypingEvent = { conversationId: string; userId: string }

// Занг: сервер танҳо сигнал мерасонад, овоз ва видео рост байни браузерҳо меравад.
// TAKEN — дар вкладкаи дигар ҷавоб доданд, UNAVAILABLE — одам онлайн нест ё алоқа манъ аст.
export type CallSignal = {
  conversationId: string
  callId: string
  kind: 'RING' | 'ACCEPT' | 'OFFER' | 'ANSWER' | 'DECLINE' | 'BUSY' | 'END'
  video: boolean
  // Маълумоти пайвасти браузер барои OFFER ва ANSWER.
  data?: string
}
export type CallEvent = Omit<CallSignal, 'kind'> & {
  kind: CallSignal['kind'] | 'TAKEN' | 'UNAVAILABLE'
  // Сигналро кӣ фиристод.
  user: UserCard
}

// Ақаллан як чиз бояд пур бошад: матн, файл, пост, Reel ё Story.
export type SendMessageInput = {
  text?: string
  mediaId?: string
  postId?: string
  reelId?: string
  storyId?: string
  replyToId?: string
  // Танҳо бо фото.
  snapshot?: boolean
  openAt?: string
}

export type DeleteFor = 'me' | 'all'

// Заметкаи кӯтоҳ дар болои чатҳо: 24 соат, танҳо дӯстони ҳамдигар мебинанд.
export type NoteTrack = 'morning' | 'neon' | 'rain' | 'drive' | 'dream' | 'party'
export type NoteInput = { text: string; track: NoteTrack | null }
export type Note = NoteInput & { user: UserCard; expiresAt: string }
export type NoteList = { own: Note | null; items: Note[] }
export type MentionEvent = { username: string }
