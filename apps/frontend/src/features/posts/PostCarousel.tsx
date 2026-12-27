'use client'

import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { UploadedMedia } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import MediaView from '@/features/media/MediaView'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { useDoubleTap } from './useDoubleTap'

interface PostCarouselProps {
  media: UploadedMedia[]
  alt: string
  inFeed?: boolean
  onDoubleLike?: () => void
}

export default function PostCarousel({
  media,
  alt,
  inFeed = false,
  onDoubleLike,
}: PostCarouselProps) {
  const { t } = useText()
  const carousel = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState(media[0]?.mediaId)
  const { handleCancel, handlePointerDown, handlePointerUp } = useDoubleTap(onDoubleLike)

  const handleMove = (index: number) => {
    const list = carousel.current
    if (!list) return
    handleCancel()
    setActiveId(media[index].mediaId)
    list.scrollLeft = index * list.clientWidth
  }

  const handleScroll = () => {
    const list = carousel.current
    if (!list || !list.clientWidth) return
    handleCancel()
    // Баъди свайп файле фаъол аст, ки дар мобайн меистад.
    const center = list.scrollLeft + list.clientWidth / 2
    const current = media.find((el, index) => (index + 1) * list.clientWidth > center)
    if (current) setActiveId(current.mediaId)
  }

  return (
    <>
      <div
        ref={carousel}
        onScroll={handleScroll}
        role="group"
        aria-label={t('Файлы публикации')}
        className={cn(
          'flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]',
          inFeed
            ? 'aspect-4/5 overflow-y-hidden [&_img]:max-h-none [&_img]:object-cover [&_video]:size-full [&_video]:object-cover'
            : '[&_img]:aspect-square [&_img]:max-h-none [&_video]:aspect-square [&_video]:object-contain',
        )}
      >
        {media.map((el, index) => (
          <div
            key={el.mediaId}
            onPointerDown={(event) => handlePointerDown(event, el.mediaId)}
            onPointerUp={(event) => handlePointerUp(event, el.mediaId)}
            onPointerCancel={handleCancel}
            onClick={(event) => {
              // Браузер видеоро пеш аз ду бор пахш ба тамоми экран мекушояд.
              if (onDoubleLike && event.detail === 2 && event.target instanceof HTMLVideoElement) {
                event.preventDefault()
              }
            }}
            className={cn(
              // Байни ду пахш навиштаи «Загрузка» набояд файлро ҷунбонад.
              'relative grid w-full shrink-0 snap-center items-center overflow-hidden [&>div>p]:pointer-events-none [&>div>p]:absolute [&>div>p]:top-0',
              inFeed
                ? 'h-full [&>div]:h-full [&>div]:grid-rows-[minmax(0,1fr)] [&_img]:size-full [&_picture]:min-h-0 [&_[role=status]]:absolute [&_[role=status]]:z-10'
                : 'aspect-square',
              onDoubleLike && 'touch-manipulation',
            )}
          >
            {el.kind === 'IMAGE' || activeId === el.mediaId ? (
              <MediaView
                mediaId={el.mediaId}
                kind={el.kind}
                alt={alt}
                autoPlay={inFeed && el.kind === 'VIDEO'}
              />
            ) : (
              <Skeleton className="size-full rounded-none" />
            )}
            {activeId === el.mediaId && index > 0 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="absolute left-2 size-11 rounded-full bg-background/90 md:size-9"
                aria-label={t('Предыдущий файл')}
                onClick={() => handleMove(index - 1)}
              >
                <ChevronLeft className="size-6" />
              </Button>
            )}
            {activeId === el.mediaId && index < media.length - 1 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="absolute right-2 size-11 rounded-full bg-background/90 md:size-9"
                aria-label={t('Следующий файл')}
                onClick={() => handleMove(index + 1)}
              >
                <ChevronRight className="size-6" />
              </Button>
            )}
          </div>
        ))}
      </div>
      {/* Интихоби файл дар карусел */}
      {media.length > 1 && (
        <div role="group" aria-label={t('Выбор файла')} className="flex justify-center">
          {media.map((el, index) => (
            <Button
              key={el.mediaId}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Файл {number} из {total}', { number: index + 1, total: media.length })}
              aria-current={activeId === el.mediaId}
              className="size-11 shrink focus-visible:ring-inset md:size-9"
              onClick={() => handleMove(index)}
            >
              <span
                className={cn(
                  'size-2 rounded-full',
                  activeId === el.mediaId ? 'bg-primary' : 'bg-muted-foreground/50',
                )}
              />
            </Button>
          ))}
        </div>
      )}
    </>
  )
}
