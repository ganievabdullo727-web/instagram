// 009 · Stories и Reels · Dev 2 · Murod
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { Reel, ReelPage, Story, StoryAuthor, StoryPage, UserCardPage } from '@instagram/shared'
import { getErrorCode } from '@/lib/api'
import { getServerApi } from '@/lib/server-api'

export async function getStoryAuthors() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<StoryAuthor[]>('/stories')
    return data
  } catch {
    return null
  }
}

export async function getUserStories(username: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Story[]>(`/stories/users/${username}`)
    return data
  } catch (error) {
    if (getErrorCode(error) === 'NOT_FOUND') return []
    return null
  }
}

export async function getStoryViewers(storyId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<UserCardPage>(`/stories/${storyId}/viewers`)
    return data
  } catch {
    return null
  }
}

export async function getStoryArchive() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<StoryPage>('/me/archive/stories')
    return data
  } catch {
    return null
  }
}

export async function getReels() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<ReelPage>('/reels')
    return data
  } catch {
    return null
  }
}

export async function getReel(reelId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Reel>(`/reels/${reelId}`)
    return data
  } catch (error) {
    if (getErrorCode(error) === 'NOT_FOUND') return null
    throw error
  }
}
