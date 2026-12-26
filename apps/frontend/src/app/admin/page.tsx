import { getReports } from '@/features/admin/admin.server'
import ReportsList from '@/features/admin/ReportsList'

export default async function AdminReportsPage() {
  return <ReportsList initialPage={await getReports()} />
}
