// 002 · Профиль · Dev 1 · Abdullo
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { GridPage, Profile, ProfileSettings, UserCardPage } from '@instagram/shared'
import { getErrorCode } from '@/lib/api'
import { getServerApi } from '@/lib/server-api'

export async function getProfileSettings() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<ProfileSettings>('/me/profile')
    return data
  } catch (error) {
    if (getErrorCode(error) === 'NOT_FOUND') return null
    throw error
  }
}

export async function getProfile(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Profile>(`/profiles/${username}`)
    return data
  } catch (error) {
    if (getErrorCode(error) === 'NOT_FOUND') return null
    throw error
  }
}

export async function getFollowers(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<UserCardPage>(`/profiles/${username}/followers`)
    return data
  } catch {
    return null
  }
}

export async function getFollowing(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<UserCardPage>(`/profiles/${username}/following`)
    return data
  } catch {
    return null
  }
}

export async function getProfilePosts(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<GridPage>(`/profiles/${username}/posts`)
    return data
  } catch {
    return null
  }
}

export async function getProfileReels(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<GridPage>(`/profiles/${username}/reels`)
    return data
  } catch {
    return null
  }
}
