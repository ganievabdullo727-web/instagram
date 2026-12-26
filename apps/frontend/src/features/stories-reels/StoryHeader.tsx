'use client'

import Link from 'next/link'
import { Pause, Play, Star, Volume2, VolumeX, X } from 'lucide-react'
import type { Story } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Progress } from '@/components/ui/progress'
import { useText } from '@/features/preferences/PreferencesProvider'
import ReportMenu from '@/features/safety/ReportMenu'
import DeleteDialog from './DeleteDialog'
import StoryAvatar from './StoryAvatar'

interface StoryHeaderProps {
  story: Story
  stories: Story[]
  progress: number
  isOwner: boolean
  paused: boolean
  muted: boolean
  onPause: () => void
  onMute: () => void
  onBusy: (open: boolean) => void
  onClose: () => void
}

// Боло: хатҳои пешрафт, автор, пауза, овоз ва меню.
export default function StoryHeader({
  story,
  stories,
  progress,
  isOwner,
  paused,
  muted,
  onPause,
  onMute,
  onBusy,
  onClose,
}: StoryHeaderProps) {
  const { t } = useText()
  const index = stories.indexOf(story)

  return (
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
              aria-label={t('История') + ' ' + (position + 1)}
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
          {story.closeOnly && (
            <Star
              role="img"
              aria-label={t('Для близких друзей')}
              className="size-5 shrink-0 rounded-full bg-close-friend fill-white p-1 text-white"
            />
          )}
        </Link>
        {story.mediaKind === 'VIDEO' && (
          <Button
            variant="ghost"
            size="icon"
            className="size-11"
            aria-label={t(muted ? 'Включить звук' : 'Выключить звук')}
            onClick={onMute}
          >
            {muted ? <VolumeX /> : <Volume2 />}
          </Button>
        )}
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t(paused ? 'Продолжить' : 'Пауза')}
          onClick={onPause}
        >
          {paused ? <Play /> : <Pause />}
        </Button>
        {isOwner && (
          <DeleteDialog id={story.id} type="STORY" onPause={onBusy} onDeleted={onClose} />
        )}
        {!isOwner && (
          <ReportMenu type="STORY" id={story.id} className="md:size-11" onPause={onBusy} />
        )}
        <Button asChild variant="ghost" size="icon" className="size-11">
          <Link href="/" aria-label={t('Закрыть')} prefetch={false}>
            <X className="size-6" />
          </Link>
        </Button>
      </div>
    </header>
  )
}
