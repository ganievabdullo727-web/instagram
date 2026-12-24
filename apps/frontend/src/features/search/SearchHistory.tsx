'use client'

import { useEffect, useRef, useState } from 'react'
import type { SearchHistoryItem } from '@instagram/shared'
import { Clock, X } from 'lucide-react'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { errorMessages } from '@/lib/error-messages'
import { clearSearchHistory, deleteSearch, getSearchHistory } from './search.api'

interface SearchHistoryProps {
  initialItems?: SearchHistoryItem[] | null
  onSelect: (query: string) => void
}

type DeleteTarget = { kind: 'all' } | { kind: 'entry'; item: SearchHistoryItem }

export default function SearchHistory({ initialItems, onSelect }: SearchHistoryProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const [items, setItems] = useState(initialItems)
  const [attempt, setAttempt] = useState(0)
  const [target, setTarget] = useState<DeleteTarget | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isClear = target?.kind === 'all'
  const actionLabel = isClear ? 'Очистить' : 'Удалить'

  useEffect(() => {
    if (attempt === 0 && initialItems !== undefined) return

    let active = true
    void getSearchHistory().then((history) => {
      if (active) setItems(history)
    })
    return () => {
      active = false
    }
  }, [attempt, initialItems])

  const handleRetry = () => {
    heading.current?.focus()
    setItems(undefined)
    setAttempt((previous) => previous + 1)
  }

  const handleOpen = (action: DeleteTarget, button: HTMLButtonElement) => {
    trigger.current = button
    setError('')
    setTarget(action)
  }

  const handleConfirm = async () => {
    if (!target || saving) return
    setSaving(true)
    setError('')
    const code =
      target.kind === 'all' ? await clearSearchHistory() : await deleteSearch(target.item.id)
    setSaving(false)
    if (code) {
      setError(errorMessages[code])
      return
    }
    if (target.kind === 'all') {
      setItems([])
    } else {
      setItems((previous) => previous?.filter((el) => el.id !== target.item.id))
    }
    setTarget(null)
  }

  return (
    <section aria-labelledby="search-history-heading" className="min-w-0 rounded-xl border p-3">
      <div className="flex min-h-11 flex-wrap items-center justify-between gap-x-3 px-2">
        <h2 id="search-history-heading" ref={heading} tabIndex={-1} className="font-semibold">
          История поиска
        </h2>
        {items && items.length > 0 && (
          <Button
            type="button"
            variant="ghost"
            className="min-h-11"
            onClick={(event) => handleOpen({ kind: 'all' }, event.currentTarget)}
          >
            Очистить всё
          </Button>
        )}
      </div>
      {items === undefined && (
        <div role="status" className="flex items-center gap-3 px-2 py-3">
          <span className="sr-only">Загружаем историю…</span>
          <Skeleton aria-hidden="true" className="size-5 rounded-full motion-reduce:animate-none" />
          <Skeleton aria-hidden="true" className="h-4 w-32 motion-reduce:animate-none" />
        </div>
      )}
      {items === null && (
        <div className="flex flex-wrap items-center gap-2 px-2 py-2">
          <p role="alert" className="text-sm text-destructive">
            Не удалось загрузить историю.
          </p>
          <Button type="button" variant="outline" className="min-h-11" onClick={handleRetry}>
            Повторить
          </Button>
        </div>
      )}
      {items?.length === 0 && (
        <p className="px-2 py-3 text-sm text-muted-foreground">История поиска пуста.</p>
      )}
      {items && items.length > 0 && (
        <ul aria-label="Недавние запросы" className="divide-y">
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
                aria-label={'Удалить запрос «' + el.query + '»'}
                className="size-11 shrink-0 text-muted-foreground"
                onClick={(event) => handleOpen({ kind: 'entry', item: el }, event.currentTarget)}
              >
                <X aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
      <AlertDialog
        open={target !== null}
        onOpenChange={(open) => {
          if (!open && !saving) setTarget(null)
        }}
      >
        <AlertDialogContent
          aria-busy={saving}
          onCloseAutoFocus={(event) => {
            event.preventDefault()
            if (trigger.current?.isConnected) trigger.current.focus()
            else heading.current?.focus()
          }}
        >
          <AlertDialogHeader>
            <AlertDialogTitle>
              {isClear ? 'Очистить историю поиска?' : 'Удалить запрос из истории?'}
            </AlertDialogTitle>
            <AlertDialogDescription className="wrap-anywhere">
              {target?.kind === 'entry'
                ? 'Запрос «' + target.item.query + '» исчезнет из истории.'
                : 'Все недавние запросы будут удалены.'}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving} className="min-h-11">
              Отмена
            </AlertDialogCancel>
            <Button
              type="button"
              variant="destructive"
              className="min-h-11"
              disabled={saving}
              onClick={handleConfirm}
            >
              {saving ? 'Сохраняем…' : actionLabel}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  )
}
