// 003 · Подписки и доступ · Dev 1 · Abdullo
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { FollowRequestPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getFollowRequests() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<FollowRequestPage>('/follow-requests')
    return data
  } catch {
    return null
  }
}
