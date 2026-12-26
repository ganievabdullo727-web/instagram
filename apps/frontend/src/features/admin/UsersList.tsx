'use client'

import { useEffect, useState } from 'react'
import type { AdminUserPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { getUsersPage } from './admin.api'
import UserRow from './UserRow'

interface UsersListProps {
  initialPage: AdminUserPage | null
}

export default function UsersList({ initialPage }: UsersListProps) {
  const { t } = useText()
  const [query, setQuery] = useState<string | null>(null)
  const [page, setPage] = useState(initialPage)
  const [loading, setLoading] = useState(false)
  const items = page?.items ?? []

  // Ҷустуҷӯ баъди каме истодан. null — ҳанӯз чизе нанавиштаанд.
  useEffect(() => {
    if (query === null) return
    let active = true
    const timer = setTimeout(async () => {
      const result = await getUsersPage(query.trim())
      if (active) setPage(result)
    }, 300)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  const handleLoadMore = async () => {
    setLoading(true)
    const result = await getUsersPage(query?.trim() ?? '', page?.nextCursor ?? undefined)
    setLoading(false)
    if (!result) return
    setPage({ items: [...items, ...result.items], nextCursor: result.nextCursor })
  }

  return (
    <section className="grid gap-4">
      <Input
        type="search"
        aria-label={t('Поиск')}
        placeholder={t('Имя или имя пользователя')}
        className="h-11 max-w-md text-base md:text-sm"
        value={query ?? ''}
        onChange={(event) => setQuery(event.target.value)}
      />
      {!page && (
        <p role="alert" className="text-destructive">
          {t(errorMessages.SERVER_ERROR)}
        </p>
      )}
      {page && items.length === 0 && <p>{t('Никого не найдено.')}</p>}
      <ul className="divide-y">
        {items.map((el) => (
          <UserRow
            key={el.id}
            user={el}
            onChange={(user) =>
              setPage({
                items: items.map((item) => (item.id === user.id ? user : item)),
                nextCursor: page?.nextCursor ?? null,
              })
            }
            onDelete={() =>
              setPage({
                items: items.filter((item) => item.id !== el.id),
                nextCursor: page?.nextCursor ?? null,
              })
            }
          />
        ))}
      </ul>
      {page?.nextCursor && (
        <Button variant="ghost" className="h-11" disabled={loading} onClick={handleLoadMore}>
          {t(loading ? 'Загрузка…' : 'Показать ещё')}
        </Button>
      )}
    </section>
  )
}
