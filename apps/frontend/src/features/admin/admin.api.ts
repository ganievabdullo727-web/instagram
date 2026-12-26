// Админка: дархостҳо аз браузер. Ҳуқуқро сервер месанҷад.
import type { AdminReportPage, AdminUserPage, ErrorCode } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export type ReportState = 'open' | 'closed'

export async function getUsersPage(q: string, cursor?: string) {
  try {
    const { data } = await api.get<AdminUserPage>('/admin/users', { params: { q, cursor } })
    return data
  } catch {
    return null
  }
}

export async function getReportsPage(state: ReportState, cursor?: string) {
  try {
    const params = { state, cursor }
    const { data } = await api.get<AdminReportPage>('/admin/reports', { params })
    return data
  } catch {
    return null
  }
}

// banned — ҳолат пеш аз пахш кардан.
export async function toggleBan(userId: string, banned: boolean): Promise<ErrorCode | undefined> {
  try {
    if (banned) await api.delete(`/admin/users/${userId}/ban`)
    else await api.put(`/admin/users/${userId}/ban`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteUser(userId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/admin/users/${userId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

// remove — худи пост, Reel, Story ё комментарийро ҳам нест мекунем.
export async function closeReport(
  reportId: string,
  remove: boolean,
): Promise<ErrorCode | undefined> {
  try {
    await api.post(`/admin/reports/${reportId}/close`, { remove })
  } catch (error) {
    return getErrorCode(error)
  }
}
