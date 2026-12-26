'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft, ChevronRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react'
import type { Story } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { getMediaUrl } from '@/features/media/media.api'
import { errorMessages } from '@/lib/error-messages'
import DeleteDialog from './DeleteDialog'
import LikeButton from './LikeButton'
import StoryAvatar from './StoryAvatar'
import StoryViewers from './StoryViewers'
import { viewStory } from './stories-reels.api'

interface StoryViewerProps {
  stories: Story[]
  isOwner: boolean
}

export default function StoryViewer({ stories, isOwner }: StoryViewerProps) {
  const [mounted, setMounted] = useState(false)
  const [current, setCurrent] = useState(stories.find((el) => !el.seen)?.id ?? stories[0].id)
  const story = stories.find((el) => el.id === current) ?? stories[0]
  const handleMount = (element: HTMLElement | null) => {
    if (element && !mounted) setMounted(true)
  }

  return (
    <main
      ref={handleMount}
      className="grid h-dvh place-items-center dark bg-black text-foreground md:bg-popover"
    >
      <h1 className="sr-only">Истории {story.author.username}</h1>
      {mounted && (
        <StoryPlayer
          key={story.id}
          story={story}
          stories={stories}
          isOwner={isOwner}
          onChange={setCurrent}
        />
      )}
    </main>
  )
}

interface StoryPlayerProps extends StoryViewerProps {
  story: Story
  onChange: (id: string) => void
}

function StoryPlayer({ story, stories, isOwner, onChange }: StoryPlayerProps) {
  const router = useRouter()
  const video = useRef<HTMLVideoElement>(null)
  const [progress, setProgress] = useState(0)
  const [ready, setReady] = useState(false)
  const [held, setHeld] = useState(false)
  const [stopped, setStopped] = useState(false)
  const [dialog, setDialog] = useState(false)
  const [muted, setMuted] = useState(true)
  const [error, setError] = useState('')
  const paused = held || stopped || dialog
  const isVideo = story.mediaKind === 'VIDEO'
  const src = getMediaUrl(story.mediaId)
  let index = 0
  for (const el of stories) {
    if (el.id === story.id) break
    index += 1
  }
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

  // Пауза останавливает показ, но не срок жизни истории.
  useEffect(() => {
    const end = new Date(story.createdAt).getTime() + 24 * 60 * 60 * 1000
    const timer = setTimeout(() => {
      router.replace(isOwner ? '/archive/stories' : '/')
      router.refresh()
    }, end - Date.now())
    return () => clearTimeout(timer)
  }, [story.createdAt, isOwner, router])

  useEffect(() => {
    const player = video.current
    if (!player) return
    if (paused) player.pause()
    else
      void player.play().catch((error) => {
        if (error.name === 'NotAllowedError') setStopped(true)
      })
  }, [paused])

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
        {isVideo ? (
          <video
            ref={video}
            src={src}
            muted={muted}
            playsInline
            aria-label="История"
            className="size-full object-contain"
            onPlaying={handleReady}
            onEnded={handleNext}
            onTimeUpdate={(event) => {
              const player = event.currentTarget
              if (player.duration)
                setProgress(Math.round((player.currentTime / player.duration) * 100))
            }}
            onError={() => setError('Файл недоступен.')}
          />
        ) : (
          <picture className="size-full">
            <img
              // Фото могло загрузиться до того, как React начал слушать onLoad.
              ref={(el) => {
                if (el?.complete && el.naturalWidth > 0) void handleReady()
              }}
              src={src}
              alt="История"
              draggable={false}
              onLoad={handleReady}
              onError={() => setError('Файл недоступен.')}
              className="size-full object-contain"
            />
          </picture>
        )}
      </div>
      <header className="absolute inset-x-0 top-0 grid gap-2 bg-black/40 p-2">
        <div className="flex gap-1">
          {stories.map((el, position) => {
            let value = position < index ? 100 : 0
            if (el.id === story.id) value = progress
            return (
              <Progress
                key={el.id}
                value={value}
                aria-valuenow={value}
                aria-label={'История ' + (position + 1)}
                className="h-0.5 bg-primary-foreground/40 [&>div]:bg-primary-foreground"
              />
            )
          })}
        </div>
        <div className="flex items-center">
          <Link
            href={'/profile/' + story.author.username}
            className="mr-auto flex min-w-0 items-center gap-2"
          >
            <StoryAvatar user={story.author} />
            <span className="truncate font-semibold">{story.author.username}</span>
          </Link>
          {isVideo && (
            <Button
              variant="ghost"
              size="icon"
              className="size-11"
              aria-label={muted ? 'Включить звук' : 'Выключить звук'}
              onClick={() => setMuted(!muted)}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={paused ? 'Продолжить' : 'Пауза'}
            onClick={() => setStopped(!stopped)}
          >
            {paused ? <Play /> : <Pause />}
          </Button>
          {isOwner && (
            <DeleteDialog id={story.id} type="STORY" onPause={setDialog} onDeleted={handleClose} />
          )}
          <Button asChild variant="ghost" size="icon" className="size-11">
            <Link href="/" aria-label="Закрыть" prefetch={false}>
              <X className="size-6" />
            </Link>
          </Button>
        </div>
      </header>
      {previous && (
        <Button
          className="absolute top-1/2 left-0 size-11"
          variant="ghost"
          size="icon"
          aria-label="Предыдущая история"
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
          aria-label="Следующая история"
          onClick={handleNext}
        >
          <ChevronRight />
        </Button>
      )}
      <footer className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/40 p-2">
        {isOwner && <StoryViewers storyId={story.id} onPause={setDialog} />}
        {!ready && !error && <p role="status">Загрузка…</p>}
        {error && <p role="alert">{error}</p>}
        <div className="ml-auto">
          <LikeButton id={story.id} type="STORY" initialLiked={story.liked} />
        </div>
      </footer>
    </article>
  )
}
