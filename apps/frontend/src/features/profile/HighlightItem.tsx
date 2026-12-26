'use client'

import { useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { MediaContent } from '@/features/media/MediaView'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogDeleteHighlight from './DialogDeleteHighlight'
import { getHighlightUrl, type Highlight } from './highlights.api'
import StoryPreview from './StoryPreview'

interface HighlightItemProps {
  highlight: Highlight
  isOwner: boolean
  onDelete: (id: string) => void
}

// Як доира дар профил. Пахш кунӣ — Story-ҳояш якто-якто мекушоянд.
export default function HighlightItem({ highlight, isOwner, onDelete }: HighlightItemProps) {
  const { t } = useText()
  const [position, setPosition] = useState(0)
  const cover = highlight.stories[0]
  const story = highlight.stories[position]
  if (!cover || !story) return null

  return (
    <Dialog onOpenChange={(open) => open && setPosition(0)}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="grid h-auto w-[5.5rem] shrink-0 justify-items-center gap-2 px-1 py-1.5"
        >
          <span className="size-16 overflow-hidden rounded-full border-2 border-border bg-muted p-0.5">
            <span className="block size-full overflow-hidden rounded-full">
              <StoryPreview kind={cover.mediaKind} src={getHighlightUrl(cover.mediaId)} />
            </span>
          </span>
          <span className="block w-full truncate text-xs">{highlight.title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md [&_video]:max-h-[57dvh] [&_video]:object-contain"
        onKeyDown={(event) => {
          if (event.target instanceof HTMLVideoElement || event.defaultPrevented) return
          if (event.key === 'ArrowLeft') setPosition((prev) => Math.max(0, prev - 1))
          if (event.key === 'ArrowRight')
            setPosition((prev) => Math.min(highlight.stories.length - 1, prev + 1))
        }}
      >
        <DialogHeader className="pr-9">
          <DialogTitle className="wrap-anywhere">{highlight.title}</DialogTitle>
          <DialogDescription aria-live="polite">
            {t('История {current} из {total}', {
              current: position + 1,
              total: highlight.stories.length,
            })}
          </DialogDescription>
        </DialogHeader>
        <MediaContent
          key={story.id}
          src={getHighlightUrl(story.mediaId)}
          kind={story.mediaKind}
          alt={t('История {current} из {total}', {
            current: position + 1,
            total: highlight.stories.length,
          })}
        />
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="size-11 md:size-9"
            disabled={position === 0}
            aria-label={t('Предыдущая история')}
            onClick={() => setPosition(position - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          {isOwner && (
            <DialogDeleteHighlight id={highlight.id} onDeleted={() => onDelete(highlight.id)} />
          )}
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="size-11 md:size-9"
            disabled={position === highlight.stories.length - 1}
            aria-label={t('Следующая история')}
            onClick={() => setPosition(position + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
