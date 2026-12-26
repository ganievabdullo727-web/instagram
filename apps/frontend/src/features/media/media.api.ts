// 013 · Файлҳо · Dev 3 · Daler
// Аватар, пост, Stories, Reels ва чат ҳаминро истифода мебаранд.
import type { ErrorCode, MediaPurpose, UploadedMedia } from '@instagram/shared'
import { upload } from '@vercel/blob/client'
import { api, getErrorCode } from '@/lib/api'

// Суроға барои <img>, <video> ва <audio>.
export function getMediaUrl(mediaId: string) {
  return `/api/media/${mediaId}`
}

// Ҳар бор як файл. Сатр — рамзи хато, объект — mediaId-и тайёр.
export async function uploadMedia(
  file: Blob,
  purpose: MediaPurpose,
): Promise<UploadedMedia | ErrorCode> {
  try {
    // Дар Vercel файл рост ба анбор меравад: ба сервер танҳо 4,5 МБ мумкин.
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
