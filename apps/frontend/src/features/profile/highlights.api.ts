// Актуальное: Story-ҳои интихобшуда дар профил.
import { api } from '@/lib/api'

export type HighlightStory = {
  id: string
  mediaId: string
  mediaKind: 'IMAGE' | 'VIDEO'
  createdAt: string
}
export type Highlight = { id: string; title: string; stories: HighlightStory[] }

export function getHighlightUrl(mediaId: string) {
  return '/api/preview/highlights/media/' + encodeURIComponent(mediaId)
}

export async function getHighlights(username: string) {
  try {
    const path = '/preview/highlights/' + encodeURIComponent(username)
    const { data } = await api.get<{ items: Highlight[] }>(path)
    return data.items
  } catch {
    return null
  }
}

// Story-ҳои ман, ки ба актуальное гузоштан мумкин.
export async function getHighlightStories() {
  try {
    const { data } = await api.get<{ items: HighlightStory[] }>('/preview/highlight-stories')
    return data.items
  } catch {
    return null
  }
}

export async function createHighlight(title: string, storyIds: string[]) {
  try {
    const { data } = await api.post<Highlight>('/preview/highlights', { title, storyIds })
    return data
  } catch {
    return null
  }
}

// true — нест шуд.
export async function deleteHighlight(id: string) {
  try {
    await api.delete('/preview/highlights/' + encodeURIComponent(id))
    return true
  } catch {
    return false
  }
}
