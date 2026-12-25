'use client'

import { Badge } from '@/components/ui/badge'
import { useCountersZustand } from './useCountersZustand'

interface UnreadBadgeProps {
  kind: 'notifications' | 'chats'
}

// Число у значка меню. Уведомления и Direct считаются отдельно, 011-AC17.
export default function UnreadBadge({ kind }: UnreadBadgeProps) {
  const count = useCountersZustand((state) => state[kind])
  if (count === 0) return null
  return (
    <Badge
      aria-label={'Непрочитанных: ' + count}
      className="absolute -top-1 -right-2 h-4 min-w-4 bg-destructive px-1 text-primary-foreground"
    >
      {count > 99 ? '99+' : count}
    </Badge>
  )
}
