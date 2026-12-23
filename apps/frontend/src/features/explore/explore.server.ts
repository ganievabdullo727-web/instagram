// 008 · Explore и сохранённое · Dev 2 · Murod
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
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
