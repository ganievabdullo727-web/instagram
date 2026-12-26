'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { CurrentUser, Note, NoteList } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { socket } from '@/features/notifications/live-events'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogMyNote from './DialogMyNote'
import DialogNote from './DialogNote'
import { getNotes } from './direct.api'

interface DirectNotesProps {
  user: CurrentUser
}

export default function DirectNotes({ user }: DirectNotesProps) {
  const { t } = useText()
  const [notes, setNotes] = useState<NoteList | null>(null)
  const [error, setError] = useState(false)
  const [attempt, setAttempt] = useState(0)
  // Стрелки нужны мыши: на телефоне ряд листают пальцем.
  const [canGoBack, setCanGoBack] = useState(false)
  const [canGoNext, setCanGoNext] = useState(true)
  const rowRef = useRef<HTMLDivElement>(null)

  // Друг написал или удалил заметку, либо связь восстановилась: читаем список заново.
  useEffect(() => {
    let last = 0
    const refresh = async () => {
      const current = last + 1
      last = current
      const list = await getNotes()
      if (current !== last) return
      setError(!list)
      if (list) setNotes(list)
    }
    const handleRefresh = () => void refresh()
    socket.on('note', handleRefresh)
    socket.on('connect', handleRefresh)
    handleRefresh()
    return () => {
      last = -1
      socket.off('note', handleRefresh)
      socket.off('connect', handleRefresh)
    }
  }, [attempt])

  // Когда выходят 24 часа ближайшей заметки, список обновляется сам.
  useEffect(() => {
    if (!notes) return
    const all = notes.own ? [notes.own, ...notes.items] : notes.items
    if (all.length === 0) return
    const next = Math.min(...all.map((el) => Date.parse(el.expiresAt)))
    const timer = setTimeout(
      () => setAttempt((prev) => prev + 1),
      Math.max(1000, next - Date.now() + 500),
    )
    return () => clearTimeout(timer)
  }, [notes])

  const handleChange = (own: Note | null) => {
    setNotes((prev) => ({ own, items: prev?.items ?? [] }))
  }

  const handleMove = (step: number) => {
    rowRef.current?.scrollBy({ left: step * 208, behavior: 'smooth' })
  }

  return (
    <section aria-label={t('Заметки')} className="relative shrink-0">
      {/* Загрузка */}
      {!notes && !error && (
        <div role="status" aria-label={t('Загрузка…')} className="flex gap-4 px-4 py-3">
          <Skeleton className="size-18 rounded-full" />
          <Skeleton className="size-18 rounded-full" />
          <Skeleton className="size-18 rounded-full" />
        </div>
      )}
      {/* Ошибка */}
      {!notes && error && (
        <div className="flex items-center justify-between gap-2 px-4 py-2 text-sm">
          <p role="alert" className="text-destructive">
            {t('Не удалось загрузить заметки.')}
          </p>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 md:min-h-8"
            onClick={() => setAttempt(attempt + 1)}
          >
            {t('Повторить')}
          </Button>
        </div>
      )}
      {/* Моя заметка и заметки друзей */}
      {notes && (
        <div
          ref={rowRef}
          className="flex snap-x scroll-px-3 gap-2 overflow-x-auto px-3 pt-1 pb-3 [scrollbar-width:none]"
          onScroll={(event) => {
            const { scrollLeft, scrollWidth, clientWidth } = event.currentTarget
            setCanGoBack(scrollLeft > 4)
            setCanGoNext(scrollLeft + clientWidth < scrollWidth - 4)
          }}
        >
          <DialogMyNote user={user} note={notes.own} onChange={handleChange} />
          {notes.items.map((el) => (
            <DialogNote key={el.user.id} note={el} />
          ))}
        </div>
      )}
      {/* Стрелки на компьютере */}
      {notes && notes.items.length > 2 && canGoBack && (
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={t('Предыдущие заметки')}
          className="absolute top-18 left-1 z-20 hidden size-7 rounded-full shadow-md md:flex"
          onClick={() => handleMove(-1)}
        >
          <ChevronLeft />
        </Button>
      )}
      {notes && notes.items.length > 2 && canGoNext && (
        <Button
          type="button"
          variant="secondary"
          size="icon"
          aria-label={t('Следующие заметки')}
          className="absolute top-18 right-1 z-20 hidden size-7 rounded-full shadow-md md:flex"
          onClick={() => handleMove(1)}
        >
          <ChevronRight />
        </Button>
      )}
    </section>
  )
}
