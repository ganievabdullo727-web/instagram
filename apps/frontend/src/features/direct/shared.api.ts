// Пост, Reel ва Story, ки ба чат фиристоданд. Ҳуқуқи гирандаро сервер аз нав месанҷад.
import type { ErrorCode, Post, Reel, Story } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getSharedPost(postId: string): Promise<Post | ErrorCode> {
  try {
    const { data } = await api.get<Post>(`/posts/${postId}`)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getSharedReel(reelId: string): Promise<Reel | ErrorCode> {
  try {
    const { data } = await api.get<Reel>(`/reels/${reelId}`)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getSharedStory(storyId: string): Promise<Story | ErrorCode> {
  try {
    const { data } = await api.get<Story>(`/stories/${storyId}`)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}
