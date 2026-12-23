// 003 · Подписки и доступ · Dev 1 · Abdullo
// Запросы из браузера: кнопки, формы и догрузка списков.
import type { ErrorCode, FollowRequestPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

// followed — состояние до нажатия.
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

// rejected: true — отклонить, false — одобрить.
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
