'use client'

import { useRef, useState, type PointerEvent } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { UploadedMedia } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import MediaView from '@/features/media/MediaView'
import { cn } from '@/lib/utils'

interface PostCarouselProps {
  media: UploadedMedia[]
  alt: string
  inFeed?: boolean
  onDoubleLike?: () => void
}

interface Tap {
  mediaId: string
  pointerId: number
  pointerType: string
  time: number
  x: number
  y: number
}

const tapDelay = 350
const maxMovement = 12
const maxDistance = 24

export default function PostCarousel({
  media,
  alt,
  inFeed = false,
  onDoubleLike,
}: PostCarouselProps) {
  const carousel = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState(media[0]?.mediaId)
  const [press, setPress] = useState<Tap | null>(null)
  const [firstTap, setFirstTap] = useState<Tap | null>(null)

  const handleCancel = () => {
    setPress(null)
    setFirstTap(null)
  }

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>, mediaId: string) => {
    if (!onDoubleLike) return
    const isMedia =
      event.target instanceof HTMLImageElement || event.target instanceof HTMLVideoElement
    if (!isMedia || !event.isPrimary || event.button !== 0) return handleCancel()
    setPress({
      mediaId,
      pointerId: event.pointerId,
      pointerType: event.pointerType,
      time: event.timeStamp,
      x: event.clientX,
      y: event.clientY,
    })
  }

  const handlePointerUp = (event: PointerEvent<HTMLDivElement>, mediaId: string) => {
    if (!press || !onDoubleLike) return
    const dx = event.clientX - press.x
    const dy = event.clientY - press.y
    const moved = dx * dx + dy * dy > maxMovement * maxMovement
    const held = event.timeStamp - press.time > tapDelay
    const samePress = press.pointerId === event.pointerId && press.mediaId === mediaId
    if (!samePress || moved || held) return handleCancel()

    setPress(null)
    // У двух касаний одного файла могут быть разные pointerId.
    const sameFile = firstTap?.mediaId === mediaId && firstTap.pointerType === press.pointerType
    if (!sameFile || press.time - firstTap.time > tapDelay) return setFirstTap(press)

    const x = press.x - firstTap.x
    const y = press.y - firstTap.y
    if (x * x + y * y > maxDistance * maxDistance) return setFirstTap(press)

    setFirstTap(null)
    onDoubleLike()
  }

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
    // После свайпа активен файл, который занимает центр карусели.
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
        aria-label="Файлы публикации"
        className={cn(
          'flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none]',
          inFeed
            ? 'aspect-4/3 overflow-y-hidden [&_img]:max-h-none [&_img]:object-contain [&_video]:max-h-full'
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
              // Браузер открывает видео на весь экран до события двойного клика.
              if (onDoubleLike && event.detail === 2 && event.target instanceof HTMLVideoElement) {
                event.preventDefault()
              }
            }}
            className={cn(
              // Статус загрузки MediaView не должен сдвигать файл между двумя касаниями.
              'relative grid w-full shrink-0 snap-center items-center overflow-hidden [&>div>p]:pointer-events-none [&>div>p]:absolute [&>div>p]:top-0',
              inFeed
                ? 'h-full [&>div]:h-full [&>div]:grid-rows-[minmax(0,1fr)] [&_img]:size-full [&_picture]:min-h-0 [&_[role=status]]:absolute [&_[role=status]]:z-10'
                : 'aspect-square',
              onDoubleLike && 'touch-manipulation',
            )}
          >
            {el.kind === 'IMAGE' || activeId === el.mediaId ? (
              <MediaView mediaId={el.mediaId} kind={el.kind} alt={alt} />
            ) : (
              <Skeleton className="size-full rounded-none" />
            )}
            {activeId === el.mediaId && index > 0 && (
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="absolute left-2 size-11 rounded-full bg-background/90 md:size-9"
                aria-label="Предыдущий файл"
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
                aria-label="Следующий файл"
                onClick={() => handleMove(index + 1)}
              >
                <ChevronRight className="size-6" />
              </Button>
            )}
          </div>
        ))}
      </div>
      {/* Выбор файла в карусели */}
      {media.length > 1 && (
        <div role="group" aria-label="Выбор файла" className="flex justify-center">
          {media.map((el, index) => (
            <Button
              key={el.mediaId}
              type="button"
              variant="ghost"
              size="icon"
              aria-label={'Файл ' + (index + 1) + ' из ' + media.length}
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
