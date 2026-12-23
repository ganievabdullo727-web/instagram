// 012 · Уведомления · Dev 3 · Daler
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { NotificationPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getNotifications() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<NotificationPage>('/notifications')
    return data
  } catch {
    return null
  }
}
