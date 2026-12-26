// 007 · Лента, лайки, комментарии · Dev 2 · Murod
// Запросы из браузера: кнопки, формы и догрузка списков.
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

// liked — состояние до нажатия.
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
