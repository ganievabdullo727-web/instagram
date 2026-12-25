'use client'

import { useEffect } from 'react'
import { listenEvents } from './live-events'
import { getNotificationsPage } from './notifications.api'
import { useCountersZustand } from './useCountersZustand'

// Ставится один раз в общую оболочку: держит соединение и обновляет счётчик в меню.
export default function LiveCounters() {
  const setNotifications = useCountersZustand((state) => state.setNotifications)

  useEffect(() => {
    let last = 0
    const refresh = async () => {
      const current = last + 1
      last = current
      const page = await getNotificationsPage()
      if (page && current === last) setNotifications(page.unreadCount)
    }
    const unlisten = listenEvents(() => void refresh())
    return () => {
      last = -1
      unlisten()
    }
  }, [setNotifications])

  return null
}
