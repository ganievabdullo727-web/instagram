// 007 · Лента ва лайк · Dev 2 · Murod
// Дархостҳо аз браузер: тугма, форма, давоми рӯйхат.
import type { ErrorCode, FeedPage, UserCardPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getFeedPage(cursor?: string) {
  try {
    const { data } = await api.get<FeedPage>('/feed', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

// liked — ҳолат пеш аз пахш.
export async function togglePostLike(
  postId: string,
  liked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (liked) await api.delete(`/posts/${postId}/like`)
    else await api.put(`/posts/${postId}/like`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getPostLikesPage(postId: string, cursor?: string) {
  try {
    const { data } = await api.get<UserCardPage>(`/posts/${postId}/likes`, { params: { cursor } })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}
