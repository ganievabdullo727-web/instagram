'use client'

import { useEffect } from 'react'
import { Hourglass } from 'lucide-react'
import type { Message } from '@instagram/shared'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getTime } from './chat-time'

const day = 24 * 60 * 60 * 1000

interface CapsuleMessageProps {
  message: Message
  // Вақташ расид — чатро аз нав мехонем, сервер матнро медиҳад.
  onOpen: () => void
}

// Капсулаи вақт: паём то рӯзи таъиншуда пӯшида меистад.
export default function CapsuleMessage({ message, onOpen }: CapsuleMessageProps) {
  const { language, t } = useText()
  const { locked } = message
  const openAt = message.openAt ?? ''

  useEffect(() => {
    if (!locked) return
    const wait = new Date(openAt).getTime() - Date.now()
    // Таймери хеле дароз дар браузер дуруст кор намекунад.
    if (wait > day) return
    const timer = setTimeout(onOpen, Math.max(wait, 0) + 1000)
    return () => clearTimeout(timer)
  }, [locked, openAt, onOpen])

  if (locked) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-dashed border-muted-foreground px-4 py-3">
        <Hourglass aria-hidden="true" className="size-6 shrink-0" />
        <p>
          <span className="block font-semibold">{t('Капсула времени')}</span>
          <span className="text-sm text-muted-foreground">
            {t('Откроется {time}', { time: getTime(openAt, language) })}
          </span>
        </p>
      </div>
    )
  }

  return (
    <p className="flex items-center gap-1 px-3 pb-0.5 text-xs text-muted-foreground">
      <Hourglass aria-hidden="true" className="size-3" />
      {t('Капсула времени: {time}', { time: getTime(openAt, language) })}
    </p>
  )
}
