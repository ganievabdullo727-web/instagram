'use client'

import type { UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import PersonRow from '@/features/interface/PersonRow'
import { useText } from '@/features/preferences/PreferencesProvider'

interface SearchResultsProps {
  // null — ҷустуҷӯ нашуд.
  users?: UserCard[] | null
  loading: boolean
  onRetry: () => void
}

export default function SearchResults({ users, loading, onRetry }: SearchResultsProps) {
  const { t } = useText()

  if (loading)
    return (
      <div role="status" className="flex items-center gap-3 rounded-lg border p-3">
        <span className="sr-only">{t('Ищем пользователей…')}</span>
        <Skeleton aria-hidden="true" className="size-10 rounded-full" />
        <Skeleton aria-hidden="true" className="h-4 w-32" />
      </div>
    )
  if (!users)
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
        <p role="alert" className="flex-1 text-sm text-destructive">
          {t('Не удалось выполнить поиск.')}
        </p>
        <Button type="button" variant="outline" className="min-h-11" onClick={onRetry}>
          {t('Повторить поиск')}
        </Button>
      </div>
    )
  if (users.length === 0)
    return (
      <p
        role="status"
        className="rounded-lg border border-dashed px-3 py-5 text-center text-sm text-muted-foreground"
      >
        {t('Ничего не найдено.')}
      </p>
    )
  return (
    <ul aria-label={t('Результаты поиска')} className="divide-y rounded-xl border px-3">
      {users.map((el) => (
        <li key={el.id}>
          <PersonRow user={el} />
        </li>
      ))}
    </ul>
  )
}
