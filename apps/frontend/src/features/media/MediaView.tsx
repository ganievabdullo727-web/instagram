'use client'

import { useState } from 'react'
import type { MediaKind } from '@instagram/shared'
import { getMediaUrl } from './media.api'

interface MediaViewProps {
  mediaId: string
  kind: MediaKind
  alt: string
}

interface MediaContentProps {
  src: string
  kind: MediaKind
  alt: string
}

export function MediaContent({ src, kind, alt }: MediaContentProps) {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  if (status === 'error') {
    return (
      <p role="status" className="rounded-lg bg-muted p-3 text-sm">
        Файл недоступен.
      </p>
    )
  }
  const handleError = () => setStatus('error')
  const handleLoad = () => setStatus('ready')
  return (
    <div className="grid min-w-0 gap-2">
      {status === 'loading' && (
        <p role="status" className="text-sm text-muted-foreground">
          Загрузка файла…
        </p>
      )}
      {kind === 'VIDEO' && (
        <video
          src={src}
          aria-label={alt}
          controls
          playsInline
          preload="metadata"
          onLoadedMetadata={handleLoad}
          onError={handleError}
          className="w-full rounded-lg"
        />
      )}
      {kind === 'AUDIO' && (
        <audio
          src={src}
          aria-label={alt}
          controls
          preload="metadata"
          onLoadedMetadata={handleLoad}
          onError={handleError}
          className="w-full"
        />
      )}
      {kind === 'IMAGE' && (
        <picture className="block">
          <img
            src={src}
            alt={alt}
            className="max-h-96 w-full rounded-lg object-contain"
            loading="lazy"
            onLoad={handleLoad}
            onError={handleError}
          />
        </picture>
      )}
    </div>
  )
}

export default function MediaView({ mediaId, kind, alt }: MediaViewProps) {
  const src = getMediaUrl(encodeURIComponent(mediaId))
  return <MediaContent key={src + kind} src={src} kind={kind} alt={alt} />
}
