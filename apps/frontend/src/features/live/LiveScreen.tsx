'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Eye, Volume2, VolumeX } from 'lucide-react'
import type { Live, LiveCountEvent } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import UserAvatar from '@/features/interface/UserAvatar'
import { socket } from '@/features/notifications/live-events'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { attachStream } from '@/lib/webrtc'
import LiveChat from './LiveChat'

interface LiveScreenProps {
  live: Live
  stream: MediaStream | null
  isHost: boolean
  // Тугма дар кунҷи рости боло: тамом кардан ё баромадан.
  children: ReactNode
}

// Экрани эфир: видео, автор, чанд кас мебинад ва чат.
export default function LiveScreen({ live, stream, isHost, children }: LiveScreenProps) {
  const { t } = useText()
  const [count, setCount] = useState(0)
  // Браузер видеоро бе пахши одам танҳо бе овоз сар мекунад.
  const [muted, setMuted] = useState(true)

  useEffect(() => {
    const handleCount = (event: LiveCountEvent) => {
      if (event.liveId === live.id) setCount(event.count)
    }
    socket.on('live-count', handleCount)
    return () => {
      socket.off('live-count', handleCount)
    }
  }, [live.id])

  return (
    <section
      aria-label={t('Эфир {name}', { name: live.host.username })}
      className="relative mx-auto dark h-[calc(100dvh-94px-env(safe-area-inset-bottom))] w-full max-w-xl overflow-hidden bg-black text-foreground md:h-dvh"
    >
      <video
        ref={(el) => attachStream(el, stream)}
        autoPlay
        playsInline
        muted={isHost || muted}
        aria-label={t('Видео эфира')}
        className={cn('size-full object-cover', isHost && '-scale-x-100')}
      />
      <header className="absolute inset-x-0 top-0 flex items-center gap-2 bg-black/40 p-3">
        <UserAvatar user={live.host} />
        <div className="min-w-0 flex-1">
          <h1 className="truncate font-semibold">{live.host.username}</h1>
          {live.title && <p className="truncate text-sm">{live.title}</p>}
        </div>
        <span className="rounded-md bg-like px-2 py-1 text-xs font-semibold">{t('Эфир')}</span>
        <span
          role="status"
          aria-label={t('Зрителей: {count}', { count })}
          className="flex items-center gap-1 tabular-nums"
        >
          <Eye aria-hidden="true" className="size-4" /> {count}
        </span>
        {!isHost && (
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={t(muted ? 'Включить звук' : 'Выключить звук')}
            onClick={() => setMuted(!muted)}
          >
            {muted ? <VolumeX className="size-6" /> : <Volume2 className="size-6" />}
          </Button>
        )}
        {children}
      </header>
      <LiveChat liveId={live.id} />
    </section>
  )
}
