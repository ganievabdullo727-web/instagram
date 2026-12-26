'use client'

import { useEffect, useRef, useState } from 'react'
import type { SearchHistoryItem } from '@instagram/shared'
import { Clock, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import DialogClearHistory from './DialogClearHistory'
import { deleteSearch, getSearchHistory } from './search.api'

interface SearchHistoryProps {
  initialItems?: SearchHistoryItem[] | null
  onSelect: (query: string) => void
}

export default function SearchHistory({ initialItems, onSelect }: SearchHistoryProps) {
  const { t } = useText()
  const heading = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [items, setItems] = useState(initialItems)
  const [attempt, setAttempt] = useState(0)
  const [open, setOpen] = useState(false)
  const [pendingIds, setPendingIds] = useState<string[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    if (attempt === 0 && initialItems !== undefined) return

    let active = true
    const load = async () => {
      const history = await getSearchHistory()
      if (active) setItems(history)
    }
    void load()
    return () => {
      active = false
    }
  }, [attempt, initialItems])

  const handleRetry = () => {
    heading.current?.focus()
    setItems(undefined)
    setAttempt((previous) => previous + 1)
  }

  const handleRemove = async (id: string, button: HTMLButtonElement) => {
    if (pendingIds.includes(id)) return
    setPendingIds((previous) => [...previous, id])
    setError('')
    const code = await deleteSearch(id)
    setPendingIds((previous) => previous.filter((el) => el !== id))
    if (code) {
      setError(errorMessages[code])
      return
    }
    if (document.activeElement === button) heading.current?.focus()
    setItems((previous) => previous?.filter((el) => el.id !== id))
  }

  const handleOpenClear = (button: HTMLButtonElement) => {
    trigger.current = button
    setError('')
    setOpen(true)
  }

  return (
    <section aria-labelledby="search-history-heading" className="min-w-0 rounded-xl border p-3">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-2">
        <h2 id="search-history-heading" ref={heading} tabIndex={-1} className="font-semibold">
          {t('История поиска')}
        </h2>
        {items && items.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            disabled={pendingIds.length > 0}
            onClick={(event) => handleOpenClear(event.currentTarget)}
          >
            {t('Очистить всё')}
          </Button>
        )}
      </div>
      {items === undefined && (
        <div role="status" className="flex items-center gap-3 px-2 py-3">
          <span className="sr-only">{t('Загружаем историю…')}</span>
          <Skeleton aria-hidden="true" className="size-5 rounded-full motion-reduce:animate-none" />
          <Skeleton aria-hidden="true" className="h-4 w-32 motion-reduce:animate-none" />
        </div>
      )}
      {items === null && (
        <div className="flex flex-wrap items-center gap-2 px-2 py-2">
          <p role="alert" className="text-sm text-destructive">
            {t('Не удалось загрузить историю.')}
          </p>
          <Button type="button" variant="outline" className="min-h-11" onClick={handleRetry}>
            {t('Повторить')}
          </Button>
        </div>
      )}
      {!open && error && (
        <p role="alert" className="px-2 py-2 text-sm text-destructive">
          {t(error)}
        </p>
      )}
      {items?.length === 0 && (
        <p className="px-2 py-3 text-sm text-muted-foreground">{t('История поиска пуста.')}</p>
      )}
      {items && items.length > 0 && (
        <ul aria-label={t('Недавние запросы')} className="divide-y">
          {items.map((el) => (
            <li key={el.id} className="flex min-w-0 items-center gap-2 py-1">
              <Button
                type="button"
                variant="ghost"
                className="h-auto min-h-11 min-w-0 flex-1 justify-start gap-3 py-2 whitespace-normal wrap-anywhere text-left"
                onClick={() => onSelect(el.query)}
              >
                <Clock aria-hidden="true" className="text-muted-foreground" />
                <span className="min-w-0">{el.query}</span>
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('Удалить запрос «{query}»', { query: el.query })}
                aria-disabled={pendingIds.includes(el.id)}
                className="size-11 shrink-0 text-muted-foreground aria-disabled:opacity-50"
                onClick={(event) => handleRemove(el.id, event.currentTarget)}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      {open && (
        <DialogClearHistory
          onCleared={() => setItems([])}
          onClose={() => setOpen(false)}
          onFocus={() => {
            if (trigger.current?.isConnected) trigger.current.focus()
            else heading.current?.focus()
          }}
        />
      )}
    </section>
  )
}
