// 006 · Dev 2 · Murod
import type { UserCard } from './access.js'

export type PostMedia = {
  mediaId: string
  kind: 'IMAGE' | 'VIDEO'
}

// Один вид карточки для ленты, страницы поста и архива.
export type Post = {
  id: string
  author: UserCard
  caption: string
  createdAt: string
  media: PostMedia[]
  liked: boolean
  saved: boolean
  // null — автор скрыл число, а смотрит не он.
  likeCount: number | null
  commentCount: number
  commentsDisabled: boolean
  // Настройка автора. Зрителю всегда false.
  hideLikes: boolean
  archived: boolean
}

// mediaIds в порядке выбора, от 1 до 10.
export type CreatePostInput = { mediaIds: string[]; caption?: string }

// Состава файлов здесь нет: менять его после публикации нельзя, 006-AC7.
export type UpdatePostInput = {
  caption?: string
  hideLikes?: boolean
  commentsDisabled?: boolean
}
