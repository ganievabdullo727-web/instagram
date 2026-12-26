// Админка: хондан барои саҳифа дар сервери Next.js. null — хато.
import type { AdminReportPage, AdminStats, AdminUserPage } from '@instagram/shared'
import { getServerApi } from '@/lib/server-api'

export async function getStats() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<AdminStats>('/admin/stats')
    return data
  } catch {
    return null
  }
}

export async function getUsers() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<AdminUserPage>('/admin/users')
    return data
  } catch {
    return null
  }
}

export async function getReports() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<AdminReportPage>('/admin/reports')
    return data
  } catch {
    return null
  }
}
