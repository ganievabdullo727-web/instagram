// 013 · Медиа · Dev 3 · Daler
// Этими функциями пользуются аватар, посты, Stories, Reels и чат.
import type { ErrorCode, MediaPurpose, UploadedMedia } from '@instagram/shared'
import { upload } from '@vercel/blob/client'
import { api, getErrorCode } from '@/lib/api'

// Адрес для <img>, <video> и <audio>.
export function getMediaUrl(mediaId: string) {
  return `/api/media/${mediaId}`
}

// Один файл за раз. Строка — код ошибки, объект — готовый mediaId.
export async function uploadMedia(
  file: Blob,
  purpose: MediaPurpose,
): Promise<UploadedMedia | ErrorCode> {
  try {
    // На Vercel файл идёт прямо в хранилище: запрос к серверу там ограничен 4,5 МБ.
    if (process.env.NEXT_PUBLIC_DIRECT_UPLOAD === '1') {
      const blob = await upload('incoming/' + crypto.randomUUID(), file, {
        access: 'private',
        handleUploadUrl: '/api/media/blob',
      })
      const body = { pathname: blob.pathname, purpose }
      const { data } = await api.post<UploadedMedia>('/media/complete', body)
      return data
    }
    const { data } = await api.post<UploadedMedia>('/media', file, {
      params: { purpose },
      headers: { 'Content-Type': file.type || 'application/octet-stream' },
    })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}
