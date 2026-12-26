// 001 · Аккаунт и сеанс · Dev 1 · Abdullo
import type { AuthMethods, CurrentUser } from '@instagram/shared'
import { getErrorCode } from '@/lib/api'
import { getServerApi } from '@/lib/server-api'

// null — гость. На закрытой странице вызовите redirect('/login').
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

// Google, SMS ва барқарор кардани парол фаъол аст? Хато — тугмаҳоро нишон намедиҳем.
export async function getAuthMethods() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<AuthMethods>('/auth/methods')
    return data
  } catch {
    return null
  }
}
