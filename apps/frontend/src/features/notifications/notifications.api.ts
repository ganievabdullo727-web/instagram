// 012 · Хабарҳо · Dev 3 · Daler
// Дархостҳо аз браузер: тугма, форма, давоми рӯйхат.
import type { ErrorCode, NotificationPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getNotificationsPage(cursor?: string) {
  try {
    const { data } = await api.get<NotificationPage>('/notifications', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

export async function readNotification(notificationId: string): Promise<ErrorCode | undefined> {
  try {
    await api.patch(`/notifications/${notificationId}/read`)
  } catch (error) {
    return getErrorCode(error)
  }
}
