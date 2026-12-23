// 009 · Stories и Reels · Dev 2 · Murod
// Запросы из браузера: кнопки, формы и догрузка списков.
import type {
  CreateReelInput,
  CreateStoryInput,
  ErrorCode,
  Reel,
  ReelPage,
  Story,
  StoryPage,
  UserCardPage,
} from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

// Строка — код ошибки, объект — готовая запись.
export async function createStory(input: CreateStoryInput): Promise<Story | ErrorCode> {
  try {
    const { data } = await api.post<Story>('/stories', input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteStory(storyId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/stories/${storyId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// liked — состояние до нажатия.
export async function toggleStoryLike(
  storyId: string,
  liked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (liked) await api.delete(`/stories/${storyId}/like`)
    else await api.put(`/stories/${storyId}/like`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function viewStory(storyId: string): Promise<ErrorCode | undefined> {
  try {
    await api.put(`/stories/${storyId}/view`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getStoryViewersPage(storyId: string, cursor?: string) {
  try {
    const { data } = await api.get<UserCardPage>(`/stories/${storyId}/viewers`, {
      params: { cursor },
    })
    return data
  } catch {
    return null
  }
}

export async function getStoryArchivePage(cursor?: string) {
  try {
    const { data } = await api.get<StoryPage>('/me/archive/stories', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

export async function getReelsPage(cursor?: string) {
  try {
    const { data } = await api.get<ReelPage>('/reels', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

// Строка — код ошибки, объект — готовая запись.
export async function createReel(input: CreateReelInput): Promise<Reel | ErrorCode> {
  try {
    const { data } = await api.post<Reel>('/reels', input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteReel(reelId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/reels/${reelId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// liked — состояние до нажатия.
export async function toggleReelLike(
  reelId: string,
  liked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (liked) await api.delete(`/reels/${reelId}/like`)
    else await api.put(`/reels/${reelId}/like`)
  } catch (error) {
    return getErrorCode(error)
  }
}
