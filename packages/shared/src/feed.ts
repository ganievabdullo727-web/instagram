// 007 · Dev 2 · Murod
import type { UserCard } from './access.js'
import type { Post } from './posts.js'

export type FeedPage = { items: Post[]; nextCursor: string | null }

export type Comment = {
  id: string
  // Яктояш null: комментарий ё ба пост аст, ё ба Reel.
  postId: string | null
  reelId: string | null
  parentId: string | null
  author: UserCard
  text: string
  createdAt: string
  liked: boolean
  likeCount: number
  replyCount: number
}

export type CommentPage = { items: Comment[]; nextCursor: string | null }

export type CreateCommentInput = { text: string; parentId?: string }
