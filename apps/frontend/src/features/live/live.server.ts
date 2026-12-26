// Эфир: хондан барои саҳифа дар сервери Next.js.
import type { Live } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

// Эфирҳои онҳое, ки обуна ҳастам. Хато шавад — рӯйхати холӣ, лента бояд кор кунад.
export async function getLives() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Live[]>('/lives')
    return data
  } catch {
    return []
  }
}

export async function getLive(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Live>('/lives/' + encodeURIComponent(username))
    return data
  } catch {
    return null
  }
}
