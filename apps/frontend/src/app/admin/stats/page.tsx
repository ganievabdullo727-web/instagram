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
    <dl className="max-w-md divide-y">
      {rows.map((el) => (
        <div key={el.label} className="flex items-baseline justify-between gap-4 py-3">
          <dt className="text-muted-foreground">
            <T text={el.label} />
          </dt>
          <dd className="text-lg font-semibold tabular-nums">{el.count}</dd>
        </div>
      ))}
    </dl>
  )
}
