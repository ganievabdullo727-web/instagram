'use client'

import { useState } from 'react'
import type { FollowRequestPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getFollowRequestsPage } from './access.api'
import FollowRequestRow from './FollowRequestRow'

interface FollowRequestsListProps {
  initialPage: FollowRequestPage | null
}
export default function FollowRequestsList({ initialPage }: FollowRequestsListProps) {
  const { t } = useText()
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(initialPage ? '' : 'Не удалось загрузить запросы.')
  const handleLoadMore = async () => {
    setSaving(true)
    const page = await getFollowRequestsPage(cursor ?? undefined)
    setSaving(false)
    if (!page) return setError('Не удалось загрузить запросы.')
    setError('')
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => prev.find((item) => item.id === el.id) === undefined),
    ])
    setCursor(page.nextCursor)
  }
  return (
    <section className="flex flex-col text-sm">
      {items.map((el) => (
        <FollowRequestRow
          key={el.id}
          request={el}
          onAnswer={() => setItems((prev) => prev.filter((item) => item.id !== el.id))}
        />
      ))}
      {items.length === 0 && !cursor && !error && (
        <p role="status" className="p-5 text-center">
          {t('Нет запросов на подписку.')}
        </p>
      )}
      {error && (
        <p role="alert" className="p-3 text-center text-destructive">
          {t(error)}
        </p>
      )}
      {(cursor || error) && (
        <Button
          type="button"
          variant="ghost"
          disabled={saving}
          className="min-h-11"
          onClick={handleLoadMore}
        >
          {t(error ? 'Повторить' : 'Показать ещё')}
        </Button>
      )}
    </section>
  )
}
