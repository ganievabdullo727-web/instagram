import type { ErrorCode, GridPage, Profile, ProfileSettings, UserCardPage } from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 002 · Профиль · Dev 1 · Abdullo
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/me/profile · 002-AC1
// Данные своего профиля для формы настроек.
export async function getProfileSettings(userId: string): Promise<ProfileSettings | ErrorCode> {
  return notReady('002 getProfileSettings', { userId })
}

// PATCH /api/me/profile · 002-AC1, 002-AC2, 002-AC3
// Сохранить свой профиль. Владелец только из userId. Занятое имя — USERNAME_TAKEN. Аватар
// проверить через checkMedia. При смене isPrivate вызвать changePrivacy из access.
export async function updateProfile(
  userId: string,
  settings: ProfileSettings,
): Promise<ErrorCode | undefined> {
  return notReady('002 updateProfile', { userId, settings })
}

// GET /api/profiles/:username · 002-AC4, 002-AC5, 002-AC6, 002-AC7
// Профиль по имени. До одобрения закрытый профиль отдаёт только аватар, имена, биографию и три
// счётчика: website равен null, canSeeContent равен false.
export async function getProfile(userId: string, username: string): Promise<Profile | ErrorCode> {
  return notReady('002 getProfile', { userId, username })
}

// GET /api/profiles/:username/followers · 002-AC5, 002-AC6
// Одобренные подписчики. Нет доступа к профилю — FORBIDDEN.
export async function getFollowers(
  userId: string,
  username: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  return notReady('002 getFollowers', { userId, username, cursor })
}

// GET /api/profiles/:username/following · 002-AC5, 002-AC6
// Одобренные подписки. Нет доступа к профилю — FORBIDDEN.
export async function getFollowing(
  userId: string,
  username: string,
  cursor?: string,
): Promise<UserCardPage | ErrorCode> {
  return notReady('002 getFollowing', { userId, username, cursor })
}

// GET /api/profiles/:username/posts · 002-AC7, 002-AC8
// Активные посты автора, новые сверху. Без архива. Нет доступа — FORBIDDEN.
export async function getProfilePosts(
  userId: string,
  username: string,
  cursor?: string,
): Promise<GridPage | ErrorCode> {
  return notReady('002 getProfilePosts', { userId, username, cursor })
}

// GET /api/profiles/:username/reels · 002-AC7, 002-AC8
// Reels автора, новые сверху. Нет доступа — FORBIDDEN.
export async function getProfileReels(
  userId: string,
  username: string,
  cursor?: string,
): Promise<GridPage | ErrorCode> {
  return notReady('002 getProfileReels', { userId, username, cursor })
}
