'use client'

// Ҳолати чати кушода: паёмҳо, кӣ онлайн аст, кӣ менависад, чӣ хонда шуд.
import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type {
  Conversation,
  LiveEvent,
  Message,
  MessagePage,
  PresenceEvent,
  TypingEvent,
} from '@instagram/shared'
import { listenEvents, socket } from '@/features/notifications/live-events'
import { getConversationById, getMessagesPage, readMessages } from './direct.api'

const loadError = 'Не удалось загрузить сообщения.'
// Алоқаи ҳамсӯҳбат канда шавад ҳам, «печатает…» баъди 3 сония меравад.
const typingLifetime = 3_000

interface ChatInput {
  initialConversation: Conversation
  initialPage: MessagePage | null
  userId: string
  // Рақами нав — паёмҳоро аз нав мехонем.
  version: number
  setVersion: (update: (prev: number) => number) => void
}

export function useChat({
  initialConversation,
  initialPage,
  userId,
  version,
  setVersion,
}: ChatInput) {
  const router = useRouter()
  const { id } = initialConversation
  const [chat, setChat] = useState(initialConversation)
  // Мисли сервер: паёми нав дар аввал.
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor ?? null)
  const [pages, setPages] = useState(1)
  const [error, setError] = useState(initialPage ? '' : loadError)
  const [typingId, setTypingId] = useState('')
  const [atBottom, setAtBottom] = useState(true)
  // null — вкладкаро ҳанӯз иваз накардаанд.
  const [visible, setVisible] = useState<boolean | null>(null)
  // Соати одам танҳо дар браузер маълум аст.
  const [ready, setReady] = useState(false)
  const unreadId = items.find((el) => el.senderId !== userId && !el.readAt)?.id

  // Ҳамаи саҳифаҳои кушодаро аз нав мехонем: нест кардан, реакция ва «Просмотрено» намоён мешавад.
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
      if (conversation) setChat(conversation)
      setItems(loaded)
      setCursor(next)
      setError('')
      setReady(true)
    }
    const unlisten = listenEvents((event?: LiveEvent) => {
      if (event && event.targetId !== id) return
      if (event?.kind === 'CHAT_DELETED') return router.push('/direct')
      if (event?.kind === 'MESSAGE') setTypingId('')
      void refresh()
    })
    void refresh()
    return () => {
      last = -1
      unlisten()
    }
  }, [id, pages, version, router])

  // Кӣ онлайн аст ва кӣ менависад.
  const partnerId = chat.user.id
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    const handlePresence = (event: PresenceEvent) => {
      if (event.userId !== partnerId) return
      setChat((prev) => ({ ...prev, online: event.online }))
      if (!event.online) setTypingId('')
      // Ҷавобе, ки пеш аз ин сигнал рафта буд, кӯҳна аст. Аз нав мехонем.
      setVersion((prev) => prev + 1)
    }
    const handleTyping = (event: TypingEvent) => {
      if (event.conversationId !== id) return
      setTypingId(event.userId)
      clearTimeout(timer)
      timer = setTimeout(() => setTypingId(''), typingLifetime)
    }
    socket.on('presence', handlePresence)
    socket.on('typing', handleTyping)
    return () => {
      clearTimeout(timer)
      socket.off('presence', handlePresence)
      socket.off('typing', handleTyping)
    }
  }, [id, partnerId, setVersion])

  useEffect(() => {
    const handleVisible = () => setVisible(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', handleVisible)
    return () => document.removeEventListener('visibilitychange', handleVisible)
  }, [])

  // Хонда шуд — танҳо вақте паём дар экрани кушода намоён аст.
  useEffect(() => {
    if (!unreadId || !atBottom || visible === false || document.visibilityState !== 'visible')
      return
    const read = async () => {
      const code = await readMessages(id)
      if (!code) setVersion((prev) => prev + 1)
    }
    void read()
  }, [id, unreadId, atBottom, visible, setVersion])

  const addMessage = (message: Message) => {
    setItems((prev) => [message, ...prev.filter((el) => el.id !== message.id)])
    setVersion((prev) => prev + 1)
  }

  return {
    chat,
    items,
    error,
    ready,
    typingId,
    hasMore: cursor !== null,
    loadingMore: !error && items.length <= (pages - 1) * 20,
    loadMore: () => setPages(pages + 1),
    reload: () => setVersion((prev) => prev + 1),
    addMessage,
    setAtBottom,
    block: () => setChat((prev) => ({ ...prev, canSend: false })),
  }
}
