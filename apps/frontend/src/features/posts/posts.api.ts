// 006 · Публикации и архив · Dev 2 · Murod
// Запросы из браузера: кнопки, формы и догрузка списков.
import type { CreatePostInput, ErrorCode, GridPage, Post, UpdatePostInput } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'
import { uploadMedia } from '@/features/media/media.api'

export async function uploadPost(
  files: File[],
  caption: string,
  onUploaded?: (count: number) => void,
): Promise<Post | ErrorCode> {
  if (files.length === 0 || files.length > 10) return 'VALIDATION'

  const mediaIds: string[] = []
  for (const file of files) {
    const result = await uploadMedia(file, 'POST')
    if (typeof result === 'string') return result
    mediaIds.push(result.mediaId)
    onUploaded?.(mediaIds.length)
  }

  return createPost({ mediaIds, caption })
}

// Строка — код ошибки, объект — готовая запись.
export async function createPost(input: CreatePostInput): Promise<Post | ErrorCode> {
  try {
    const { data } = await api.post<Post>('/posts', input)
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

// archived — состояние до нажатия.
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
