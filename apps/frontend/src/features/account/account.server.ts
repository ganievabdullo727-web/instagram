// 001 · Аккаунт ва сеанс · Dev 1 · Abdullo
import type { CurrentUser } from '@instagram/shared'
import { getErrorCode } from '@/lib/api'
import { getServerApi } from '@/lib/server-api'

// null — меҳмон. Дар саҳифаи пӯшида redirect('/login') кунед.
export async function getCurrentUser() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<CurrentUser>('/auth/me')
    return data
  } catch (error) {
    if (getErrorCode(error) === 'UNAUTHORIZED') return null
    throw error
  }
}
