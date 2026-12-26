'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { Story } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import StoryFooter from './StoryFooter'
import StoryHeader from './StoryHeader'
import StoryMedia from './StoryMedia'
import { viewStory } from './stories-reels.api'

interface StoryPlayerProps {
  story: Story
  stories: Story[]
  isOwner: boolean
  onChange: (id: string) => void
}

export default function StoryPlayer({ story, stories, isOwner, onChange }: StoryPlayerProps) {
  const router = useRouter()
  const { t } = useText()
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [held, setHeld] = useState(false)
  const [stopped, setStopped] = useState(false)
  // Равзана кушода аст ё одам ҷавоб навишта истодааст.
  const [busy, setBusy] = useState(false)
  const [muted, setMuted] = useState(true)
  const [error, setError] = useState('')
  const paused = held || stopped || busy
  const isVideo = story.mediaKind === 'VIDEO'
  const index = stories.indexOf(story)
  const previous = stories[index - 1]
  const next = stories[index + 1]

  const handleClose = () => {
    router.replace('/')
    router.refresh()
  }

  const handleNext = () => {
    if (next) return onChange(next.id)
    handleClose()
  }

  const handleReady = async () => {
    if (ready) return
    setReady(true)
    if (isOwner || story.seen) return
    const code = await viewStory(story.id)
    if (code === 'NOT_FOUND') return router.replace('/')
    if (code) setError(errorMessages[code])
  }

  // Story 24 соат зиндагӣ мекунад, пауза ин вақтро дароз намекунад.
  useEffect(() => {
    const end = new Date(story.createdAt).getTime() + 24 * 60 * 60 * 1000
    const timer = setTimeout(() => {
      router.replace(isOwner ? '/archive/stories' : '/')
      router.refresh()
    }, end - Date.now())
    return () => clearTimeout(timer)
  }, [story.createdAt, isOwner, router])

  // Сурат 5 сония меистад, баъд Story-и дигар.
  useEffect(() => {
    if (!ready || isVideo || paused) return
    const timer = setTimeout(() => {
      if (progress < 98) return setProgress(progress + 2)
      if (next) return onChange(next.id)
      router.replace('/')
      router.refresh()
    }, 100)
    return () => clearTimeout(timer)
  }, [ready, isVideo, paused, progress, next, onChange, router])

  return (
    <article className="relative h-full max-h-dvh w-full overflow-hidden bg-black md:aspect-[9/16] md:h-[94dvh] md:w-auto md:rounded-xl">
      <div
        className="grid size-full touch-none place-items-center select-none"
        onPointerDown={() => setHeld(true)}
        onPointerUp={() => setHeld(false)}
        onPointerCancel={() => setHeld(false)}
        onPointerLeave={() => setHeld(false)}
      >
        <StoryMedia
          story={story}
          muted={muted}
          paused={paused}
          onReady={handleReady}
          onBlocked={setStopped}
          onProgress={setProgress}
          onEnded={handleNext}
          onError={() => setError('Файл недоступен.')}
        />
      </div>
      <StoryHeader
        story={story}
        stories={stories}
        progress={progress}
        isOwner={isOwner}
        paused={paused}
        muted={muted}
        onPause={() => setStopped(!stopped)}
        onMute={() => setMuted(!muted)}
        onBusy={setBusy}
        onClose={handleClose}
      />
      {previous && (
        <Button
          className="absolute top-1/2 left-0 size-11"
          variant="ghost"
          size="icon"
          aria-label={t('Предыдущая история')}
          onClick={() => onChange(previous.id)}
        >
          <ChevronLeft />
        </Button>
      )}
      {next && (
        <Button
          className="absolute top-1/2 right-0 size-11"
          variant="ghost"
          size="icon"
          aria-label={t('Следующая история')}
          onClick={handleNext}
        >
          <ChevronRight />
        </Button>
      )}
      <footer className="absolute inset-x-0 bottom-0 grid gap-1 bg-black/40 p-2">
        {!ready && !error && <p role="status">{t('Загрузка…')}</p>}
        {error && <p role="alert">{t(error)}</p>}
        <StoryFooter story={story} isOwner={isOwner} onBusy={setBusy} />
      </footer>
    </article>
  )
}
