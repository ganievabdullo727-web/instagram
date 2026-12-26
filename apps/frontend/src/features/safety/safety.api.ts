// Блок, дӯстони наздик ва жалоба: дархостҳо аз браузер.
import type { ErrorCode, ReportInput } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function sendReport(input: ReportInput): Promise<ErrorCode | undefined> {
  try {
    await api.post('/reports', input)
  } catch (error) {
    return getErrorCode(error)
  }
}

// blocked — ҳолат пеш аз пахш кардан.
export async function toggleBlock(
  userId: string,
  blocked: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (blocked) await api.delete(`/me/blocked/${userId}`)
    else await api.put(`/me/blocked/${userId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// close — ҳолат пеш аз пахш кардан.
export async function toggleCloseFriend(
  userId: string,
  close: boolean,
): Promise<ErrorCode | undefined> {
  try {
    if (close) await api.delete(`/me/close-friends/${userId}`)
    else await api.put(`/me/close-friends/${userId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}
