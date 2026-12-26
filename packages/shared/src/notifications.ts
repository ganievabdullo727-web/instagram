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
  // Пахш ба куҷо мебарад. null — дигар дастрас нест.
  postId: string | null
  storyId: string | null
  reelId: string | null
  // Сурат дар тарафи рост. null — дастрас нест ё ин обуна аст.
  media: { mediaId: string; kind: 'IMAGE' | 'VIDEO' | 'AUDIO' } | null
  createdAt: string
  read: boolean
}

export type NotificationPage = {
  items: Notification[]
  nextCursor: string | null
  unreadCount: number
}

// Сигнали Socket.IO. Маълумотро браузер аз API мегирад.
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
