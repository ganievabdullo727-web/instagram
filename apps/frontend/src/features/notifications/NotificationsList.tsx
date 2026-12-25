'use client'

import { useEffect, useState } from 'react'
import { Heart } from 'lucide-react'
import type { NotificationPage } from '@instagram/shared'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { listenEvents } from './live-events'
import NotificationRow from './NotificationRow'
import { getNotificationsPage, readNotification } from './notifications.api'
import { getDayStart } from './time'
import { useCountersZustand } from './useCountersZustand'

const loadError = 'Не удалось загрузить уведомления.'

interface NotificationsListProps {
  initialPage: NotificationPage | null
  username: string
}

export default function NotificationsList({ initialPage, username }: NotificationsListProps) {
  const { t } = useText()
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor ?? null)
  const [unreadCount, setUnreadCount] = useState(initialPage?.unreadCount ?? 0)
  // Дата зрителя известна только в браузере, поэтому группы появляются после запуска страницы.
  const [now, setNow] = useState<number | null>(null)
  const [pendingId, setPendingId] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(initialPage ? '' : loadError)
  const setNotifications = useCountersZustand((state) => state.setNotifications)

  useEffect(() => {
    const updateNow = () => setNow(Date.now())
    const start = setTimeout(updateNow)
    const timer = setInterval(updateNow, 60_000)
    return () => {
      clearTimeout(start)
      clearInterval(timer)
    }
  }, [])

  useEffect(() => {
    setNotifications(unreadCount)
  }, [unreadCount, setNotifications])

  // Новый запрос отменяет ответ прошлого. Записи объединяются по ID, счётчик даёт сервер.
  useEffect(() => {
    let last = 0
    const refresh = async () => {
      const current = last + 1
      last = current
      const page = await getNotificationsPage()
      if (!page || current !== last) return
      setError('')
      setNow(Date.now())
      setUnreadCount(page.unreadCount)
      setItems((prev) => {
        const old = prev.filter((el) => page.items.find((item) => item.id === el.id) === undefined)
        // Ни одной общей записи: пропущено больше страницы, старое догрузится по курсору.
        if (old.length === prev.length) return page.items
        return [...page.items, ...old]
      })
      setCursor((prev) => prev ?? page.nextCursor)
    }
    const unlisten = listenEvents((event) => {
      if (
        !event ||
        !['MESSAGE', 'MESSAGE_DELETED', 'MESSAGE_READ', 'REACTION'].includes(event.kind)
      )
        void refresh()
    })
    return () => {
      last = -1
      unlisten()
    }
  }, [])

  const handleRead = async (id: string) => {
    if (pendingId) return
    setPendingId(id)
    const code = await readNotification(id)
    setPendingId(null)
    if (code) return setError(errorMessages[code])
    setError('')
    setItems((prev) => prev.map((el) => (el.id === id ? { ...el, read: true } : el)))
    setUnreadCount((prev) => Math.max(prev - 1, 0))
  }

  const handleLoadMore = async () => {
    setSaving(true)
    const page = await getNotificationsPage(cursor ?? undefined)
    setSaving(false)
    if (!page) return setError(loadError)
    setError('')
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => prev.find((item) => item.id === el.id) === undefined),
    ])
    setCursor(page.nextCursor)
    setUnreadCount(page.unreadCount)
  }

  const today = now === null ? 0 : getDayStart(now)
  const week = now === null ? 0 : getDayStart(now, 7)
  const isAfter = (date: string, start: number) => new Date(date).getTime() >= start
  const groups = [
    { id: 'today', title: 'Сегодня', items: items.filter((el) => isAfter(el.createdAt, today)) },
    {
      id: 'week',
      title: 'На этой неделе',
      items: items.filter((el) => !isAfter(el.createdAt, today) && isAfter(el.createdAt, week)),
    },
    { id: 'earlier', title: 'Ранее', items: items.filter((el) => !isAfter(el.createdAt, week)) },
  ].filter((el) => el.items.length > 0)

  return (
    <>
      {/* Счётчик */}
      {unreadCount > 0 && (
        <Badge
          aria-label={t('Непрочитанных: {count}', { count: unreadCount })}
          className="mx-4 md:mx-0"
        >
          {unreadCount}
        </Badge>
      )}
      {/* Загрузка */}
      {now === null && items.length > 0 && <Skeleton className="mx-4 h-14 md:mx-0" />}
      {/* Записи по датам */}
      {now !== null &&
        groups.map((el) => (
          <section
            key={el.id}
            aria-labelledby={'notifications-' + el.id}
            className="border-b py-3 last:border-b-0"
          >
            <h2 id={'notifications-' + el.id} className="px-4 pb-2 text-base font-semibold md:px-0">
              {t(el.title)}
            </h2>
            {el.items.map((item) => (
              <NotificationRow
                key={item.id}
                item={item}
                username={username}
                now={now}
                saving={pendingId === item.id}
                onRead={() => handleRead(item.id)}
              />
            ))}
          </section>
        ))}
      {/* Пусто */}
      {items.length === 0 && !cursor && !error && (
        <div role="status" className="flex flex-col items-center gap-2 px-8 py-10 text-center">
          <Heart className="mb-2 size-16 rounded-full border-2 border-foreground p-3" />
          <p className="text-2xl font-semibold">{t('Действия с вашими публикациями')}</p>
          <p>{t('Здесь будут показаны отметки «Нравится» и комментарии к вашим публикациям.')}</p>
        </div>
      )}
      {error && (
        <p role="alert" className="p-3 text-center text-destructive">
          {t(error)}
        </p>
      )}
      {(cursor || (error && items.length === 0)) && (
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 w-full"
          disabled={saving}
          onClick={handleLoadMore}
        >
          {t(error ? 'Повторить' : 'Показать ещё')}
        </Button>
      )}
    </>
  )
}
