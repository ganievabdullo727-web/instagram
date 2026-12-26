// Хештегҳо: дархостҳо аз браузер.
import type { GridPage, TagCard } from '@instagram/shared'
import { api } from '@/lib/api'

export async function searchTags(q: string) {
  try {
    const { data } = await api.get<TagCard[]>('/search/tags', { params: { q } })
    return data
  } catch {
    return null
  }
}

export async function getTagPage(tag: string, cursor?: string) {
  try {
    const { data } = await api.get<GridPage>('/tags/' + encodeURIComponent(tag), {
      params: { cursor },
    })
    return data
  } catch {
    return null
  }
}
