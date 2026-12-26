// 004 · Ҷустуҷӯ · Dev 1 · Abdullo
// Хондан барои саҳифа дар сервер. null — хаторо нишон медиҳем, барои як сабт — notFound().
import type { SearchHistoryItem } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getSearchHistory() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<SearchHistoryItem[]>('/me/search-history')
    return data
  } catch {
    return null
  }
}
