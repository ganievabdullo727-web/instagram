// 006 · Публикации и архив · Dev 2 · Murod
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { GridPage, Post } from '@instagram/shared'
import { getErrorCode } from '@/lib/api'
import { getServerApi } from '@/lib/server-api'

export async function getPost(postId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Post>(`/posts/${postId}`)
    return data
  } catch (error) {
    if (getErrorCode(error) === 'NOT_FOUND') return null
    throw error
  }
}

export async function getPostArchive() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<GridPage>('/me/archive')
    return data
  } catch {
    return null
  }
}
