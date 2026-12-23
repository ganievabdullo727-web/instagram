// 002 · Профиль · Dev 1 · Abdullo
// Запросы из браузера: кнопки, формы и догрузка списков.
import type { ErrorCode, GridPage, ProfileSettings, UserCardPage } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function updateProfile(settings: ProfileSettings): Promise<ErrorCode | undefined> {
  try {
    await api.patch('/me/profile', settings)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getFollowersPage(username: string, cursor?: string) {
  try {
    const { data } = await api.get<UserCardPage>(`/profiles/${username}/followers`, {
      params: { cursor },
    })
    return data
  } catch {
    return null
  }
}

export async function getFollowingPage(username: string, cursor?: string) {
  try {
    const { data } = await api.get<UserCardPage>(`/profiles/${username}/following`, {
      params: { cursor },
    })
    return data
  } catch {
    return null
  }
}

export async function getProfilePostsPage(username: string, cursor?: string) {
  try {
    const { data } = await api.get<GridPage>(`/profiles/${username}/posts`, { params: { cursor } })
    return data
  } catch {
    return null
  }
}

export async function getProfileReelsPage(username: string, cursor?: string) {
  try {
    const { data } = await api.get<GridPage>(`/profiles/${username}/reels`, { params: { cursor } })
    return data
  } catch {
    return null
  }
}
