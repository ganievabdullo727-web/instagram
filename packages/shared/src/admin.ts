import type { UserCard } from './access.js'
import type { ReportReason, ReportType } from './safety.js'

export type Role = 'USER' | 'ADMIN'

export type AdminStats = {
  users: number
  // Дар 7 рӯзи охир.
  newUsers: number
  bannedUsers: number
  posts: number
  reels: number
  // Story-ҳои 24 соати охир.
  stories: number
  openReports: number
}

export type AdminUser = UserCard & {
  role: Role
  banned: boolean
  createdAt: string
  postCount: number
  reelCount: number
  reportCount: number
}
export type AdminUserPage = { items: AdminUser[]; nextCursor: string | null }

export type AdminReport = {
  id: string
  type: ReportType
  reason: ReportReason
  text: string
  createdAt: string
  closed: boolean
  reporter: UserCard
  // Соҳиби чизе, ки аз он шикоят карданд.
  user: UserCard
  mediaId: string | null
  content: string
}
export type AdminReportPage = { items: AdminReport[]; nextCursor: string | null }
