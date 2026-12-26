// 008 · Explore ва нигоҳдошта · Dev 2 · Murod
// Дархостҳо аз браузер: тугма, форма, давоми рӯйхат.
import type { ErrorCode, GridPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getExplorePage(cursor?: string) {
  try {
    const { data } = await api.get<GridPage>('/explore', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

export async function getSavedPage(cursor?: string) {
  try {
    const { data } = await api.get<GridPage>('/me/saved', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

// saved — ҳолат пеш аз пахш.
export async function toggleSavedPost(
  postId: string,
  saved: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (saved) await api.delete(`/me/saved/posts/${postId}`)
    else await api.put(`/me/saved/posts/${postId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// saved — ҳолат пеш аз пахш.
export async function toggleSavedReel(
  reelId: string,
  saved: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (saved) await api.delete(`/me/saved/reels/${reelId}`)
    else await api.put(`/me/saved/reels/${reelId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}
