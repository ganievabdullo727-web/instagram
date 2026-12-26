'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useText } from '@/features/preferences/PreferencesProvider'

// То лента биёяд, шакли пости аввалро нишон медиҳем.
export default function FeedLoading() {
  const { t } = useText()
  return (
    <div
      role="status"
      aria-label={t('Загрузка ленты')}
      className="grid gap-3 rounded-2xl border p-3"
    >
      <Skeleton className="h-9 w-40" />
      <Skeleton className="aspect-4/3 w-full rounded-xl" />
    </div>
  )
}
