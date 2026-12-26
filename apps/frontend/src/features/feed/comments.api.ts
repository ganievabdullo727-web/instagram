// Комментарийҳои пост ва Reel: дархостҳо аз браузер.
import type { Comment, CommentPage, CreateCommentInput, ErrorCode } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export type CommentType = 'POST' | 'REEL'

function getPath(type: CommentType, id: string) {
  return (type === 'POST' ? '/posts/' : '/reels/') + id + '/comments'
}

export async function getCommentsPage(type: CommentType, id: string, cursor?: string) {
  try {
    const { data } = await api.get<CommentPage>(getPath(type, id), { params: { cursor } })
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

// Сатр — рамзи хато, объект — комментарийи нав.
export async function createComment(
  type: CommentType,
  id: string,
  input: CreateCommentInput,
): Promise<Comment | ErrorCode> {
  try {
    const { data } = await api.post<Comment>(getPath(type, id), input)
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

// liked — ҳолат пеш аз пахш кардан.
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
