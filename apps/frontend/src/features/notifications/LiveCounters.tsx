'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import type { MentionEvent } from '@instagram/shared'
import DialogCall from '@/features/direct/DialogCall'
import { getConversationsPage } from '@/features/direct/direct.api'
import { translate } from '@/features/preferences/language'
import { useText } from '@/features/preferences/PreferencesProvider'
import { listenEvents, socket } from './live-events'
import { getNotificationsPage } from './notifications.api'
import { useCountersZustand } from './useCountersZustand'

// Ставится один раз в общую оболочку: держит соединение и обновляет оба счётчика в меню
// и показывает звонок на любой странице.
export default function LiveCounters() {
  const setNotifications = useCountersZustand((state) => state.setNotifications)
  const setChats = useCountersZustand((state) => state.setChats)

  const router = useRouter()
  const { language } = useText()

  // Друг упомянул меня в заметке: короткое сообщение на любой странице.
  useEffect(() => {
    const handleMention = ({ username }: MentionEvent) => {
      toast(translate(language, '{name} упомянул(-а) вас в заметке', { name: username }), {
        action: {
          label: translate(language, 'Посмотреть'),
          onClick: () => router.push('/direct'),
        },
      })
    }
    socket.on('mention', handleMention)
    return () => {
      socket.off('mention', handleMention)
    }
  }, [language, router])

  useEffect(() => {
    let last = 0
    const refresh = async () => {
      const current = last + 1
      last = current
      const notifications = await getNotificationsPage()
      const chats = await getConversationsPage()
      if (current !== last) return
      if (notifications) setNotifications(notifications.unreadCount)
      if (chats) setChats(chats.unreadCount ?? 0)
    }
    const unlisten = listenEvents(() => void refresh())
    return () => {
      last = -1
      unlisten()
    }
  }, [setNotifications, setChats])

  return <DialogCall />
}
