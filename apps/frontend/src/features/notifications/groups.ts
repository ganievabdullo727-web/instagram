import type { Notification } from '@instagram/shared'
import { getDayStart } from './time'

// Уведомленияҳоро ба «имрӯз», «ин ҳафта» ва «пештар» ҷудо мекунем. Гурӯҳи холӣ намемонад.
export function getGroups(items: Notification[], now: number) {
  const today = getDayStart(now)
  const week = getDayStart(now, 7)
  const getTime = (item: Notification) => new Date(item.createdAt).getTime()
  const groups = [
    { id: 'today', title: 'Сегодня', items: items.filter((el) => getTime(el) >= today) },
    {
      id: 'week',
      title: 'На этой неделе',
      items: items.filter((el) => getTime(el) < today && getTime(el) >= week),
    },
    { id: 'earlier', title: 'Ранее', items: items.filter((el) => getTime(el) < week) },
  ]
  return groups.filter((el) => el.items.length > 0)
}
