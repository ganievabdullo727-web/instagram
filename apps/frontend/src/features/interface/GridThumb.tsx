import { Copy, Play } from 'lucide-react'
import type { GridItem } from '@instagram/shared'
import { getMediaUrl } from '@/features/media/media.api'

interface GridThumbProps {
  item: GridItem
}

// Як катаки сетка: сурат ё кадри видео ва нишонааш дар кунҷ.
export default function GridThumb({ item }: GridThumbProps) {
  const isVideo = item.mediaKind === 'VIDEO'
  return (
    <>
      {isVideo && (
        <video
          muted
          playsInline
          preload="metadata"
          className="size-full object-cover"
          src={getMediaUrl(item.mediaId)}
        />
      )}
      {!isVideo && (
        <picture className="block size-full">
          <img
            className="size-full object-cover"
            src={getMediaUrl(item.mediaId)}
            alt=""
            loading="lazy"
          />
        </picture>
      )}
      {item.mediaCount > 1 && (
        <Copy className="absolute top-2 right-2 size-5 text-primary-foreground" aria-hidden />
      )}
      {item.mediaCount === 1 && isVideo && (
        <Play
          className="absolute top-2 right-2 size-5 fill-current text-primary-foreground"
          aria-hidden
        />
      )}
    </>
  )
}
