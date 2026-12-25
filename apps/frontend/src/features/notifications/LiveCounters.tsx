'use client'

import { useEffect } from 'react'
import { getConversationsPage } from '@/features/direct/direct.api'
import { listenEvents } from './live-events'
import { getNotificationsPage } from './notifications.api'
import { useCountersZustand } from './useCountersZustand'

// Ставится один раз в общую оболочку: держит соединение и обновляет оба счётчика в меню.
export default function LiveCounters() {
  const setNotifications = useCountersZustand((state) => state.setNotifications)
  const setChats = useCountersZustand((state) => state.setChats)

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

  return null
}
