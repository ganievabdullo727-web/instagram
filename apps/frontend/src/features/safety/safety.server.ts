// Рӯйхатҳо барои настройка: хондан дар сервери Next.js. null — хато.
import type { UserCard } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getPeople(list: 'blocked' | 'close-friends') {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<UserCard[]>('/me/' + list)
    return data
  } catch {
    return null
  }
}
