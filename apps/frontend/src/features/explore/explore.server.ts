// 008 · Explore ва нигоҳдошта · Dev 2 · Murod
// Хондан барои саҳифа дар сервер. null — хаторо нишон медиҳем, барои як сабт — notFound().
import type { GridPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getExplore() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<GridPage>('/explore')
    return data
  } catch {
    return null
  }
}

export async function getSaved() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<GridPage>('/me/saved')
    return data
  } catch {
    return null
  }
}
