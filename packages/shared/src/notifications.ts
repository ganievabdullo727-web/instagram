// 012 · Dev 3 · Daler
import type { UserCard } from './access.js'

export type NotificationKind =
  | 'POST_LIKE'
  | 'COMMENT_LIKE'
  | 'STORY_LIKE'
  | 'REEL_LIKE'
  | 'COMMENT'
  | 'REPLY'
  | 'FOLLOW'
  | 'FOLLOW_REQUEST'
  | 'REQUEST_ACCEPTED'
  | 'MENTION'
  | 'LIVE'

export type Notification = {
  id: string
  kind: NotificationKind
  actor: UserCard
  // Куда ведёт нажатие. null — объект уже недоступен.
  postId: string | null
  storyId: string | null
  reelId: string | null
  // Первый файл поста, Story или Reel для картинки справа. null — объект недоступен или это подписка.
  media: { mediaId: string; kind: 'IMAGE' | 'VIDEO' | 'AUDIO' } | null
  createdAt: string
  read: boolean
}

export type NotificationPage = {
  items: Notification[]
  nextCursor: string | null
  unreadCount: number
}

// Сигнал Socket.IO из ADR 001. Содержимое клиент запрашивает через API.
export type LiveEvent = {
  id: string
  kind:
    | NotificationKind
    | 'MESSAGE'
    | 'MESSAGE_DELETED'
    | 'MESSAGE_READ'
    | 'REACTION'
    | 'CHAT_CHANGED'
    | 'CHAT_DELETED'
  actorId: string
  recipientId: string
  targetId: string
}
