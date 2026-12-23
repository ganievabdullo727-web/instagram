// 007 · Лента, лайки, комментарии · Dev 2 · Murod
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { CommentPage, FeedPage, UserCardPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getFeed() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<FeedPage>('/feed')
    return data
  } catch {
    return null
  }
}

export async function getPostLikes(postId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<UserCardPage>(`/posts/${postId}/likes`)
    return data
  } catch {
    return null
  }
}

export async function getComments(postId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<CommentPage>(`/posts/${postId}/comments`)
    return data
  } catch {
    return null
  }
}

export async function getReplies(commentId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<CommentPage>(`/comments/${commentId}/replies`)
    return data
  } catch {
    return null
  }
}
