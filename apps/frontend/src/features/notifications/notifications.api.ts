// 012 · Уведомления · Dev 3 · Daler
// Запросы из браузера: кнопки, формы и догрузка списков.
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
