'use client'

import { Skeleton } from '@/components/ui/skeleton'
import { useText } from '@/features/preferences/PreferencesProvider'

export default function Loading() {
  const { t } = useText()
  return (
    <div
      className="flex max-w-[500px] flex-col gap-4 p-4"
      role="status"
      aria-label={t('Загрузка запросов')}
    >
      <Skeleton className="mx-auto h-6 w-48" />
      <Skeleton className="h-11" />
      <Skeleton className="h-11" />
    </div>
  )
}
