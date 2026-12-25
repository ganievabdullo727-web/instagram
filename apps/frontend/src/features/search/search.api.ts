// 004 · Поиск · Dev 1 · Abdullo
// Запросы из браузера: кнопки, формы и догрузка списков.
import type { ErrorCode, SearchHistoryItem, UserCard } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function searchUsers(q: string, mode: 'preview' | 'submit' = 'submit') {
  try {
    const params = mode === 'preview' ? { q, preview: '1' } : { q }
    const { data } = await api.get<UserCard[]>('/search/users', { params })
    return data
  } catch {
    return null
  }
}

export async function getSearchHistory() {
  try {
    const { data } = await api.get<SearchHistoryItem[]>('/me/search-history')
    return data
  } catch {
    return null
  }
}

export async function clearSearchHistory(): Promise<ErrorCode | undefined> {
  try {
    await api.delete('/me/search-history')
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteSearch(searchId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/me/search-history/${searchId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}
