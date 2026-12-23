import type { ErrorCode, SearchHistoryItem, UserCard } from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 004 · Поиск · Dev 1 · Abdullo
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/search/users · 004-AC1, 004-AC2, 004-AC4
// Искать по username и полному имени без учёта регистра, до 20 человек. Закрытые профили тоже
// находить, но отдавать только карточку. Запрос сохранить в историю.
export async function searchUsers(userId: string, text: string): Promise<UserCard[]> {
  return notReady('004 searchUsers', { userId, text })
}

// GET /api/me/search-history · 004-AC4, 004-AC7
// Моя история, новые сверху.
export async function getSearchHistory(userId: string): Promise<SearchHistoryItem[]> {
  return notReady('004 getSearchHistory', { userId })
}

// DELETE /api/me/search-history · 004-AC6, 004-AC7
// Удалить всю свою историю.
export async function clearSearchHistory(userId: string): Promise<ErrorCode | undefined> {
  return notReady('004 clearSearchHistory', { userId })
}

// DELETE /api/me/search-history/:searchId · 004-AC5, 004-AC7
// Удалить одну свою запись. Чужая — NOT_FOUND.
export async function deleteSearch(
  userId: string,
  searchId: string,
): Promise<ErrorCode | undefined> {
  return notReady('004 deleteSearch', { userId, searchId })
}
