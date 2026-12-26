'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Camera, SquarePen } from 'lucide-react'
import type { Conversation, ConversationPage, CurrentUser, PresenceEvent } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { listenEvents, socket } from '@/features/notifications/live-events'
import { useCountersZustand } from '@/features/notifications/useCountersZustand'
import { useText } from '@/features/preferences/PreferencesProvider'
import ConversationRow from './ConversationRow'
import DialogNewChat from './DialogNewChat'
import DialogCamera from './DialogCamera'
import DirectNotes from './DirectNotes'
import { getConversationsPage } from './direct.api'

const loadError = 'Не удалось загрузить диалоги.'

interface ConversationsListProps {
  initialPage: ConversationPage | null
  user: CurrentUser
  activeId?: string
  version: number
}

export default function ConversationsList({
  initialPage,
  user,
  activeId,
  version,
}: ConversationsListProps) {
  const { t } = useText()
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor ?? null)
  const [pages, setPages] = useState(1)
  const [attempt, setAttempt] = useState(0)
  const [error, setError] = useState(initialPage ? '' : loadError)
  const [now, setNow] = useState<number | null>(null)
  const setChats = useCountersZustand((state) => state.setChats)
  const Title = activeId ? 'h2' : 'h1'

  // Сигнал не несёт данных, поэтому все открытые страницы списка читаются заново.
  useEffect(() => {
    let last = 0
    const refresh = async () => {
      const current = last + 1
      last = current
      let loaded: Conversation[] = []
      let next: string | null = null
      let unreadCount = 0
      for (let index = 0; index < pages; index++) {
        const page = await getConversationsPage(next ?? undefined)
        if (current !== last) return
        if (!page) return setError(loadError)
        const known = loaded
        loaded = [
          ...known,
          ...page.items.filter((el) => known.find((item) => item.id === el.id) === undefined),
        ]
        next = page.nextCursor
        unreadCount = page.unreadCount ?? 0
        if (!next) break
      }
      setItems(loaded)
      setCursor(next)
      setChats(unreadCount)
      setNow(Date.now())
      setError('')
    }
    const handlePresence = (event: PresenceEvent) => {
      setItems((prev) =>
        prev.map((el) => (el.user.id === event.userId ? { ...el, online: event.online } : el)),
      )
      // Отменяет чтение, начатое до сигнала: его ответ мог устареть.
      void refresh()
    }
    const unlisten = listenEvents(() => void refresh())
    socket.on('presence', handlePresence)
    void refresh()
    return () => {
      last = -1
      unlisten()
      socket.off('presence', handlePresence)
    }
  }, [pages, version, attempt, setChats])

  return (
    <>
      {/* Шапка */}
      <header className="relative flex h-14 shrink-0 items-center justify-center px-4 md:h-16 md:justify-between md:px-4">
        <Button variant="ghost" size="icon" className="absolute left-1 size-11 md:hidden" asChild>
          <Link href="/" aria-label={t('На главную')}>
            <ArrowLeft className="size-6" />
          </Link>
        </Button>
        <p className="min-w-0 truncate px-24 text-xl font-semibold md:px-0">{user.username}</p>
        <span className="absolute right-1 flex md:static">
          <DialogCamera onSend={() => setAttempt((prev) => prev + 1)}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('Моментальный снимок')}
              className="size-11 md:size-9"
            >
              <Camera className="size-6" />
            </Button>
          </DialogCamera>
          <DialogNewChat username={user.username}>
            <Button
              variant="ghost"
              size="icon"
              aria-label={t('Новое сообщение')}
              className="size-11 md:size-9"
            >
              <SquarePen className="size-6" />
            </Button>
          </DialogNewChat>
        </span>
      </header>
      {/* Заметки */}
      <DirectNotes key={user.id} user={user} />
      <Title className="px-4 py-2 text-base font-semibold">{t('Сообщения')}</Title>
      {/* Диалоги */}
      <div className="min-h-0 flex-1 overflow-y-auto p-2">
        {items.map((el) => (
          <ConversationRow
            key={el.id}
            chat={el}
            userId={user.id}
            active={el.id === activeId}
            now={now}
          />
        ))}
        {/* Пусто, ошибка, догрузка */}
        {items.length === 0 && !error && (
          <p role="status" className="p-6 text-center text-muted-foreground">
            {t('Пока нет сообщений.')}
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
            className="min-h-11 w-full"
            disabled={!error && items.length <= (pages - 1) * 20}
            onClick={() => (error ? setAttempt(attempt + 1) : setPages(pages + 1))}
          >
            {t(error ? 'Повторить' : 'Показать ещё')}
          </Button>
        )}
      </div>
    </>
  )
}
