'use client'

import { Fragment, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Phone, Video } from 'lucide-react'
import type {
  Conversation,
  LiveEvent,
  Message,
  MessagePage,
  PresenceEvent,
  TypingEvent,
} from '@instagram/shared'
import { Avatar, AvatarBadge, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getMediaUrl } from '@/features/media/media.api'
import { listenEvents, socket } from '@/features/notifications/live-events'
import type { Language } from '@/features/preferences/language'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getConversationById, getMessagesPage, readMessages } from './direct.api'
import MessageForm from './MessageForm'
import MessageRow from './MessageRow'
import { useCallZustand } from './useCallZustand'

const loadError = 'Не удалось загрузить сообщения.'
// 011-AC16: надпись исчезает не позднее 5 секунд, даже если связь собеседника оборвалась.
const typingLifetime = 3_000
const hour = 60 * 60 * 1000

// Время показываем перед первым сообщением и после перерыва дольше часа.
function needsTime(message: Message, previous?: Message) {
  if (!previous) return true
  return new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() > hour
}

function getTime(date: string, language: Language) {
  return new Date(date).toLocaleString(language, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

interface ChatProps {
  initialConversation: Conversation
  initialPage: MessagePage | null
  userId: string
  version: number
  setVersion: (update: (prev: number) => number) => void
}

export default function Chat({
  initialConversation,
  initialPage,
  userId,
  version,
  setVersion,
}: ChatProps) {
  const { language, t } = useText()
  const { id, user: partner } = initialConversation
  // Как на сервере: новые сообщения первыми.
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor ?? null)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState(initialPage ? '' : loadError)
  const [online, setOnline] = useState(initialConversation.online)
  const [canSend, setCanSend] = useState(initialConversation.canSend)
  const [typing, setTyping] = useState(false)
  const [atBottom, setAtBottom] = useState(true)
  // null — вкладку ещё не переключали. Чат мог открыться и в фоновой вкладке.
  const [visible, setVisible] = useState<boolean | null>(null)
  // Часовой пояс зрителя известен только в браузере.
  const [ready, setReady] = useState(false)
  const startCall = useCallZustand((state) => state.startCall)
  const listRef = useRef<HTMLDivElement>(null)
  const unreadId = items.find((el) => el.senderId !== userId && !el.readAt)?.id
  const seenId = items.find((el) => el.senderId === userId && el.readAt)?.id
  const messages = [...items].reverse()

  // Все открытые страницы читаются заново: так видны отмена, реакции и прочтение старых сообщений.
  useEffect(() => {
    let last = 0
    const refresh = async () => {
      const current = last + 1
      last = current
      let loaded: Message[] = []
      let next: string | null = null
      for (let index = 0; index < pages; index++) {
        const page = await getMessagesPage(id, next ?? undefined)
        if (current !== last) return
        if (!page) return setError(loadError)
        loaded = [...loaded, ...page.items]
        next = page.nextCursor
        if (!next) break
      }
      const conversation = await getConversationById(id)
      if (current !== last) return
      if (conversation) {
        setOnline(conversation.online)
        setCanSend(conversation.canSend)
      }
      setItems(loaded)
      setCursor(next)
      setError('')
      setReady(true)
    }
    const unlisten = listenEvents((event?: LiveEvent) => {
      if (event && event.targetId !== id) return
      if (event?.kind === 'MESSAGE') setTyping(false)
      void refresh()
    })
    void refresh()
    return () => {
      last = -1
      unlisten()
    }
  }, [id, pages, version])

  // Присутствие и «печатает…».
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const handlePresence = (event: PresenceEvent) => {
      if (event.userId !== partner.id) return
      setOnline(event.online)
      if (!event.online) setTyping(false)
      // Отменяет чтение, начатое до сигнала: его ответ мог устареть.
      setVersion((prev) => prev + 1)
    }
    const handleTyping = (event: TypingEvent) => {
      if (event.conversationId !== id) return
      setTyping(true)
      clearTimeout(timer)
      timer = setTimeout(() => setTyping(false), typingLifetime)
    }
    socket.on('presence', handlePresence)
    socket.on('typing', handleTyping)
    return () => {
      clearTimeout(timer)
      socket.off('presence', handlePresence)
      socket.off('typing', handleTyping)
    }
  }, [id, partner.id, setVersion])

  useEffect(() => {
    const handleVisible = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', handleVisible)
    return () => document.removeEventListener('visibilitychange', handleVisible)
  }, [])

  // Прочитано — только когда новое сообщение на экране открытой вкладки, 011-AC13.
  useEffect(() => {
    if (!unreadId || !atBottom || visible === false || document.visibilityState !== 'visible')
      return
    const read = async () => {
      const code = await readMessages(id)
      if (!code) setVersion((prev) => prev + 1)
    }
    void read()
  }, [id, unreadId, atBottom, visible, setVersion])

  const handleSend = (message: Message) => {
    setItems((prev) => [message, ...prev.filter((el) => el.id !== message.id)])
    listRef.current?.scrollTo({ top: 0 })
    setVersion((prev) => prev + 1)
  }

  return (
    <section aria-label={t('Чат')} className="flex min-w-0 flex-1 flex-col">
      {/* Собеседник */}
      <header className="flex h-15 shrink-0 items-center gap-1 border-b px-1 md:h-16 md:px-4">
        <Button variant="ghost" size="icon" className="size-11 md:hidden" asChild>
          <Link href="/direct" aria-label={t('К диалогам')}>
            <ArrowLeft className="size-6" />
          </Link>
        </Button>
        <Link
          href={'/profile/' + partner.username}
          className="flex min-h-11 min-w-0 items-center gap-3 rounded-lg"
        >
          <Avatar className="size-10 md:size-11">
            {partner.avatarId && <AvatarImage src={getMediaUrl(partner.avatarId)} alt="" />}
            <AvatarFallback>{partner.username.slice(0, 1).toUpperCase()}</AvatarFallback>
            {online && <AvatarBadge className="size-3" />}
          </Avatar>
          <span className="min-w-0">
            <h1
              aria-label={t('Чат {name}', { name: partner.username })}
              className="truncate font-semibold"
            >
              {partner.fullName || partner.username}
            </h1>
            <span className="block truncate text-xs text-muted-foreground">
              {partner.username}
              {online && ' · ' + t('В сети')}
            </span>
          </span>
        </Link>
        {/* Звонки */}
        {canSend && (
          <span className="ml-auto flex shrink-0">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Аудиозвонок')}
              className="size-11"
              onClick={() => startCall(id, partner, false)}
            >
              <Phone className="size-6" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Видеозвонок')}
              className="size-11"
              onClick={() => startCall(id, partner, true)}
            >
              <Video className="size-6" />
            </Button>
          </span>
        )}
      </header>
      {/* Сообщения: обратная колонка держит прокрутку у последнего */}
      <div
        ref={listRef}
        className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto"
        onScroll={(event) => setAtBottom(event.currentTarget.scrollTop > -40)}
      >
        <div className="flex flex-col gap-1 p-4">
          {cursor && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 self-center"
              disabled={!error && items.length <= (pages - 1) * 20}
              onClick={() => setPages(pages + 1)}
            >
              {t('Показать ещё')}
            </Button>
          )}
          {messages.map((el, index) => (
            <Fragment key={el.id}>
              {ready && needsTime(el, messages[index - 1]) && (
                <time
                  dateTime={el.createdAt}
                  className="py-3 text-center text-xs text-muted-foreground"
                >
                  {getTime(el.createdAt, language)}
                </time>
              )}
              <MessageRow
                message={el}
                isLast={messages[index + 1]?.senderId !== el.senderId}
                userId={userId}
                partner={partner}
                canSend={canSend}
                onChange={() => setVersion((prev) => prev + 1)}
              />
              {el.id === seenId && (
                <p className="self-end text-xs text-muted-foreground">{t('Просмотрено')}</p>
              )}
            </Fragment>
          ))}
          {items.length === 0 && !error && (
            <p role="status" className="py-10 text-center text-muted-foreground">
              {t('Напишите первое сообщение.')}
            </p>
          )}
          {error && (
            <div className="flex flex-col items-center">
              <p role="alert" className="p-3 text-destructive">
                {t(error)}
              </p>
              <Button
                type="button"
                variant="ghost"
                className="min-h-11"
                onClick={() => setVersion((prev) => prev + 1)}
              >
                {t('Повторить')}
              </Button>
            </div>
          )}
          {typing && (
            <p role="status" className="text-sm text-muted-foreground">
              {t('{name} печатает…', { name: partner.username })}
            </p>
          )}
        </div>
      </div>
      {/* Ввод или причина запрета */}
      {canSend && (
        <MessageForm
          partnerName={partner.username}
          conversationId={id}
          onSend={handleSend}
          onBlock={() => setCanSend(false)}
        />
      )}
      {!canSend && (
        <p
          role="status"
          className="shrink-0 border-t p-4 text-center text-sm text-muted-foreground"
        >
          {t('Вы не можете отправлять сообщения в этом чате.')}
        </p>
      )}
    </section>
  )
}
