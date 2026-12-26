// 012 · Хабарҳо · Dev 3 · Daler
// Хондан барои саҳифа дар сервер. null — хаторо нишон медиҳем, барои як сабт — notFound().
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
