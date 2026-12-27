'use client'

import { useRef, useState } from 'react'
import { Play, Volume2, VolumeX } from 'lucide-react'
import type { Reel } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { getMediaUrl } from '@/features/media/media.api'
import { usePlayInView } from '@/features/media/usePlayInView'
import { useText } from '@/features/preferences/PreferencesProvider'
import { useSoundZustand } from './useSoundZustand'

interface ReelVideoProps {
  reel: Reel
}

// Худи видео: дар экран намоён шавад, мехонад. Пахш — пауза, тугмаи боло — овоз.
export default function ReelVideo({ reel }: ReelVideoProps) {
  const { t } = useText()
  const { muted, setMuted } = useSoundZustand()
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)
  const [paused, setPaused] = useState(false)

  usePlayInView(video)

  // Видео метавонад пеш аз тайёр шудани React бор шавад, барои ҳамин ҳолаташро худамон мебинем.
  const checkVideo = (el: HTMLVideoElement | null) => {
    video.current = el
    if (!el) return
    if (el.error) setError(true)
    else if (el.readyState >= 1) setReady(true)
  }

  const handlePlay = () => {
    const player = video.current
    if (!player) return
    if (player.paused) void player.play().catch(() => {})
    else player.pause()
  }

  return (
    <>
      <video
        ref={checkVideo}
        src={getMediaUrl(reel.mediaId)}
        aria-label={reel.caption || 'Reel'}
        className="size-full object-contain"
        loop
        muted={muted}
        playsInline
        preload="metadata"
        onPlay={() => setPaused(false)}
        onPause={() => setPaused(true)}
        onLoadedMetadata={() => setReady(true)}
        onError={() => setError(true)}
      />
      {!error && (
        <button
          type="button"
          aria-label={t(paused ? 'Продолжить' : 'Пауза')}
          className="absolute inset-0 grid place-items-center focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none focus-visible:ring-inset"
          onClick={handlePlay}
        >
          {paused && ready && (
            <Play
              aria-hidden="true"
              className="size-16 rounded-full bg-background/50 fill-current p-4"
            />
          )}
        </button>
      )}
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t(muted ? 'Включить звук' : 'Выключить звук')}
        className="absolute top-3 right-3 size-11 rounded-full bg-background/50 md:size-9"
        onClick={() => setMuted(!muted)}
      >
        {muted ? <VolumeX className="size-5" /> : <Volume2 className="size-5" />}
      </Button>
      {error && (
        <p role="alert" className="absolute inset-x-3 top-1/2 rounded-lg bg-background p-3">
          {t('Файл недоступен.')}
        </p>
      )}
      {!ready && !error && (
        <p role="status" className="sr-only">
          {t('Загрузка файла…')}
        </p>
      )}
    </>
  )
}
