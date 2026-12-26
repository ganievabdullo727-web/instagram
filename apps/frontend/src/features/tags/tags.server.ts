// Хештегҳо: хондан барои саҳифа дар сервери Next.js.
import type { GridPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getTag(tag: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<GridPage>('/tags/' + encodeURIComponent(tag))
    return data
  } catch {
    return null
  }
}
