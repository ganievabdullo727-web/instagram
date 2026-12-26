// 006 · Dev 2 · Murod
import type { UserCard } from './access.js'

export type PostMedia = {
  mediaId: string
  kind: 'IMAGE' | 'VIDEO'
}

// Як намуд барои лента, саҳифаи пост ва архив.
export type Post = {
  id: string
  author: UserCard
  caption: string
  createdAt: string
  media: PostMedia[]
  liked: boolean
  saved: boolean
  // null — муаллиф шумораро пинҳон кардааст.
  likeCount: number | null
  commentCount: number
  commentsDisabled: boolean
  // Танзими муаллиф. Ба бинанда ҳамеша false.
  hideLikes: boolean
  archived: boolean
}

// mediaIds бо тартиби интихоб, аз 1 то 10.
export type CreatePostInput = { mediaIds: string[]; caption?: string }

// Файлҳо ин ҷо нестанд: баъди пост иваз кардан мумкин не, 006-AC7.
export type UpdatePostInput = {
  caption?: string
  hideLikes?: boolean
  commentsDisabled?: boolean
}
