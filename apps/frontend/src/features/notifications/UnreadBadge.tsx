'use client'

import { Badge } from '@/components/ui/badge'
import { useText } from '@/features/preferences/PreferencesProvider'
import { useCountersZustand } from './useCountersZustand'

interface UnreadBadgeProps {
  kind: 'notifications' | 'chats'
}

// Рақам дар назди нишонаи меню. Хабар ва Direct алоҳида шумурда мешаванд, 011-AC17.
export default function UnreadBadge({ kind }: UnreadBadgeProps) {
  const { t } = useText()
  const count = useCountersZustand((state) => state[kind])
  if (count === 0) return null
  return (
    <Badge
      aria-label={t('Непрочитанных: {count}', { count })}
      className="absolute -top-1 -right-2 h-4 min-w-4 bg-destructive px-1 text-primary-foreground"
    >
      {count > 99 ? '99+' : count}
    </Badge>
  )
}
