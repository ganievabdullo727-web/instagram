// 007 · Лента, лайки, комментарии · Dev 2 · Murod
// Запросы из браузера: кнопки, формы и догрузка списков.
import type {
  Comment,
  CommentPage,
  CreateCommentInput,
  ErrorCode,
  FeedPage,
  UserCardPage,
} from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getFeedPage(cursor?: string) {
  try {
    const { data } = await api.get<FeedPage>('/feed', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

// liked — состояние до нажатия.
export async function togglePostLike(
  postId: string,
  liked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (liked) await api.delete(`/posts/${postId}/like`)
    else await api.put(`/posts/${postId}/like`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getPostLikesPage(postId: string, cursor?: string) {
  try {
    const { data } = await api.get<UserCardPage>(`/posts/${postId}/likes`, { params: { cursor } })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getCommentsPage(postId: string, cursor?: string) {
  try {
    const { data } = await api.get<CommentPage>(`/posts/${postId}/comments`, { params: { cursor } })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getRepliesPage(commentId: string, cursor?: string) {
  try {
    const { data } = await api.get<CommentPage>(`/comments/${commentId}/replies`, {
      params: { cursor },
    })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

// Строка — код ошибки, объект — готовая запись.
export async function createComment(
  postId: string,
  input: CreateCommentInput,
): Promise<Comment | ErrorCode> {
  try {
    const { data } = await api.post<Comment>(`/posts/${postId}/comments`, input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteComment(commentId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/comments/${commentId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// liked — состояние до нажатия.
export async function toggleCommentLike(
  commentId: string,
  liked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (liked) await api.delete(`/comments/${commentId}/like`)
    else await api.put(`/comments/${commentId}/like`)
  } catch (error) {
    return getErrorCode(error)
  }
}
