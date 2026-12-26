// 006 · Пост ва архив · Dev 2 · Murod
// Дархостҳо аз браузер: тугма, форма, давоми рӯйхат.
import type { CreatePostInput, ErrorCode, GridPage, Post, UpdatePostInput } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

// Сатр — рамзи хато, объект — сабти тайёр.
export async function createPost(input: CreatePostInput): Promise<Post | ErrorCode> {
  try {
    const { data } = await api.post<Post>('/posts', input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getPostDetails(postId: string): Promise<Post | ErrorCode> {
  try {
    const { data } = await api.get<Post>(`/posts/${postId}`)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function updatePost(
  postId: string,
  input: UpdatePostInput,
): Promise<ErrorCode | undefined> {
  try {
    await api.patch(`/posts/${postId}`, input)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deletePost(postId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/posts/${postId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// archived — ҳолат пеш аз пахш.
export async function togglePostArchive(
  postId: string,
  archived: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (archived) await api.delete(`/posts/${postId}/archive`)
    else await api.put(`/posts/${postId}/archive`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function getPostArchivePage(cursor?: string) {
  try {
    const { data } = await api.get<GridPage>('/me/archive', { params: { cursor } })
    return data
  } catch {
    return null
  }
}
