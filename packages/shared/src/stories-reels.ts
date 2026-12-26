// 009 · Dev 2 · Murod
import type { UserCard } from './access.js'

export type Story = {
  id: string
  author: UserCard
  mediaId: string
  mediaKind: 'IMAGE' | 'VIDEO'
  createdAt: string
  liked: boolean
  seen: boolean
  // Танҳо дӯстони наздик мебинанд.
  closeOnly: boolean
}

// Один кружок в полосе историй. hasUnseen — цветное кольцо.
export type StoryAuthor = { user: UserCard; hasUnseen: boolean }

export type StoryPage = { items: Story[]; nextCursor: string | null }

export type CreateStoryInput = { mediaId: string; closeOnly?: boolean }

export type Reel = {
  id: string
  author: UserCard
  mediaId: string
  caption: string
  createdAt: string
  liked: boolean
  likeCount: number
  commentCount: number
  saved: boolean
}

export type ReelPage = { items: Reel[]; nextCursor: string | null }

export type CreateReelInput = { mediaId: string; caption: string }
