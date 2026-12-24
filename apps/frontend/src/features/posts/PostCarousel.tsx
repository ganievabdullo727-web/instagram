'use client'

import { useRef, useState } from 'react'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import type { UploadedMedia } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import MediaView from '@/features/media/MediaView'
import { cn } from '@/lib/utils'

interface PostCarouselProps {
  media: UploadedMedia[]
  alt: string
}

export default function PostCarousel({ media, alt }: PostCarouselProps) {
  const carousel = useRef<HTMLDivElement>(null)
  const [activeId, setActiveId] = useState(media[0]?.mediaId)

  const handleMove = (index: number) => {
    const list = carousel.current
    if (!list) return
    setActiveId(media[index].mediaId)
    list.scrollLeft = index * list.clientWidth
  }

  const handleScroll = () => {
    const list = carousel.current
    if (!list || !list.clientWidth) return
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
        className="flex snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&_img]:aspect-square [&_img]:max-h-none [&_video]:aspect-square [&_video]:object-contain"
      >
        {media.map((el, index) => (
          <div
            key={el.mediaId}
            className="relative grid aspect-square w-full shrink-0 snap-center items-center overflow-hidden"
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
