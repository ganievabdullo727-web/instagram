// 003 · Обуна ва дастрасӣ · Dev 1 · Abdullo
// Хондан барои саҳифа дар сервер. null — хаторо нишон медиҳем, барои як сабт — notFound().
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
