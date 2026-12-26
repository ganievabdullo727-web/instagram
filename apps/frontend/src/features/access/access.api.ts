// 003 · Обуна ва дастрасӣ · Dev 1 · Abdullo
// Дархостҳо аз браузер: тугма, форма, давоми рӯйхат.
import type { ErrorCode, FollowRequestPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

// followed — ҳолат пеш аз пахш.
export async function toggleFollow(
  userId: string,
  followed: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (followed) await api.delete(`/follows/${userId}`)
    else await api.put(`/follows/${userId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getFollowRequestsPage(cursor?: string) {
  try {
    const { data } = await api.get<FollowRequestPage>('/follow-requests', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

// rejected: true — рад, false — қабул.
export async function answerFollowRequest(
  requestId: string,
  rejected: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (rejected) await api.delete(`/follow-requests/${requestId}`)
    else await api.put(`/follow-requests/${requestId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function removeFollower(userId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/me/followers/${userId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}
