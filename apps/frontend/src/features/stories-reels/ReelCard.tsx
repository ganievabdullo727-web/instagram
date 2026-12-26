'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Reel } from '@instagram/shared'
import BookmarkButton from '@/features/explore/BookmarkButton'
import RichText from '@/features/interface/RichText'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import ReportMenu from '@/features/safety/ReportMenu'
import ShareButton from '@/features/share/ShareButton'
import DeleteDialog from './DeleteDialog'
import LikeButton from './LikeButton'
import ReelComments from './ReelComments'
import StoryAvatar from './StoryAvatar'

interface ReelCardProps {
  reel: Reel
  isOwner: boolean
  userId?: string
  onDelete?: (id: string) => void
}

export default function ReelCard({ reel, isOwner, userId, onDelete }: ReelCardProps) {
  const router = useRouter()
  const { t } = useText()
  const video = useRef<HTMLVideoElement>(null)
  const [ready, setReady] = useState(false)
  const [error, setError] = useState(false)

  // Видео танҳо вақте мехонад, ки дар экран намоён аст.
  useEffect(() => {
    const player = video.current
    if (!player) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.intersectionRatio >= 0.65) {
          void player.play().catch(() => {})
        } else {
          player.pause()
        }
      },
      { threshold: 0.65 },
    )
    observer.observe(player)
    return () => observer.disconnect()
  }, [reel.mediaId])

  // Видео метавонад пеш аз тайёр шудани React бор шавад, барои ҳамин ҳолаташро худамон мебинем.
  const checkVideo = (el: HTMLVideoElement | null) => {
    video.current = el
    if (!el) return
    if (el.error) setError(true)
    else if (el.readyState >= 1) setReady(true)
  }

  const handleRemove = () => {
    if (onDelete) onDelete(reel.id)
    else router.replace('/reels')
    router.refresh()
  }

  return (
    <article className="grid h-full min-h-0 min-w-0 snap-start snap-always grid-rows-[minmax(0,1fr)_auto] gap-2 py-2">
      <div className="grid min-h-0 min-w-0 grid-cols-[minmax(0,1fr)_auto] gap-1 md:gap-2">
        <div className="relative flex min-h-0 min-w-0 justify-center overflow-hidden rounded-xl bg-black">
          <video
            ref={checkVideo}
            src={getMediaUrl(reel.mediaId)}
            aria-label={reel.caption || 'Reel'}
            className="h-full max-w-full min-w-0 object-contain"
            controls
            loop
            muted
            playsInline
            preload="metadata"
            onLoadedMetadata={() => setReady(true)}
            onError={() => setError(true)}
          />
          {error && (
            <p
              role="alert"
              className="pointer-events-none absolute inset-x-2 top-2 rounded-lg bg-background p-2"
            >
              {t('Файл недоступен.')}
            </p>
          )}
          {!ready && !error && (
            <p role="status" className="sr-only">
              {t('Загрузка файла…')}
            </p>
          )}
        </div>
        {/* Тугмаҳои тарафи рост */}
        <div className="flex flex-col items-center justify-end gap-1">
          <LikeButton
            id={reel.id}
            type="REEL"
            initialLiked={reel.liked}
            likeCount={reel.likeCount}
            onUnavailable={handleRemove}
          />
          {userId && <ReelComments reel={reel} userId={userId} onUnavailable={handleRemove} />}
          <ShareButton content={{ reelId: reel.id }} path={'/reels/' + reel.id} userId={userId} />
          <BookmarkButton
            id={reel.id}
            type="REEL"
            initialSaved={reel.saved}
            onUnavailable={handleRemove}
          />
          {isOwner && <DeleteDialog id={reel.id} type="REEL" onDeleted={handleRemove} />}
          {!isOwner && <ReportMenu type="REEL" id={reel.id} />}
        </div>
      </div>
      <div className="grid min-w-0 gap-1 px-2 wrap-anywhere md:px-0">
        <Link
          className="flex w-fit items-center gap-2 font-semibold"
          href={'/profile/' + reel.author.username}
        >
          <StoryAvatar user={reel.author} />
          {reel.author.username}
        </Link>
        {reel.caption && (
          <p className="max-h-20 overflow-y-auto whitespace-pre-wrap">
            <RichText text={reel.caption} />
          </p>
        )}
      </div>
    </article>
  )
}
