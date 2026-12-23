// 004 · Поиск · Dev 1 · Abdullo
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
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
