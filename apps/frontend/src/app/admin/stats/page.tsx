import { getStats } from '@/features/admin/admin.server'
import T from '@/features/preferences/T'
import { errorMessages } from '@/lib/error-messages'

export default async function AdminStatsPage() {
  const stats = await getStats()
  if (!stats)
    return (
      <p role="alert" className="text-destructive">
        <T text={errorMessages.SERVER_ERROR} />
      </p>
    )
  const rows = [
    { label: 'Аккаунты', count: stats.users },
    { label: 'Новые за 7 дней', count: stats.newUsers },
    { label: 'Заблокированные аккаунты', count: stats.bannedUsers },
    { label: 'Публикации', count: stats.posts },
    { label: 'Reels', count: stats.reels },
    { label: 'Истории за 24 часа', count: stats.stories },
    { label: 'Открытые жалобы', count: stats.openReports },
  ]
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {rows.map((el) => (
        <div key={el.label} className="flex flex-col justify-between gap-2 rounded-xl border p-4">
          <dt className="text-sm text-muted-foreground">
            <T text={el.label} />
          </dt>
          <dd className="text-3xl font-semibold tabular-nums">{el.count}</dd>
        </div>
      ))}
    </dl>
  )
}
