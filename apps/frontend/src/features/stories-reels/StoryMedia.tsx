'use client'

import { useEffect, useRef } from 'react'
import type { Story } from '@instagram/shared'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'

interface StoryMediaProps {
  story: Story
  muted: boolean
  paused: boolean
  onReady: () => void
  // Браузер намонд, ки видео худаш сар шавад.
  onBlocked: (stopped: boolean) => void
  onProgress: (value: number) => void
  onEnded: () => void
  onError: () => void
}

export default function StoryMedia({
  story,
  muted,
  paused,
  onReady,
  onBlocked,
  onProgress,
  onEnded,
  onError,
}: StoryMediaProps) {
  const { t } = useText()
  const video = useRef<HTMLVideoElement>(null)
  const src = getMediaUrl(story.mediaId)

  useEffect(() => {
    const player = video.current
    if (!player) return
    if (paused) player.pause()
    else
      void player.play().catch((error) => {
        if (error.name === 'NotAllowedError') onBlocked(true)
      })
  }, [paused, onBlocked])

  if (story.mediaKind === 'VIDEO')
    return (
      <video
        ref={video}
        src={src}
        muted={muted}
        playsInline
        aria-label={t('История')}
        className="size-full object-contain"
        onPlaying={onReady}
        onEnded={onEnded}
        onTimeUpdate={(event) => {
          const player = event.currentTarget
          if (player.duration) onProgress(Math.round((player.currentTime / player.duration) * 100))
        }}
        onError={onError}
      />
    )

  return (
    <picture className="size-full">
      <img
        // Сурат метавонад пеш аз гӯш кардани onLoad бор шавад.
        ref={(el) => {
          if (el?.complete && el.naturalWidth > 0) onReady()
        }}
        src={src}
        alt={t('История')}
        draggable={false}
        onLoad={onReady}
        onError={onError}
        className="size-full object-contain"
      />
    </picture>
  )
}
