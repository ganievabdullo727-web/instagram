'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Reel } from '@instagram/shared'
import BookmarkButton from '@/features/explore/BookmarkButton'
import MediaView from '@/features/media/MediaView'
import DeleteDialog from './DeleteDialog'
import LikeButton from './LikeButton'
import StoryAvatar from './StoryAvatar'

interface ReelCardProps {
  reel: Reel
  isOwner: boolean
  onDelete?: (id: string) => void
}

export default function ReelCard({ reel, isOwner, onDelete }: ReelCardProps) {
  const router = useRouter()
  const [ready, setReady] = useState(false)

  const handleReady = (element: HTMLDivElement | null) => {
    if (element && !ready) setReady(true)
  }

  const handleRemove = () => {
    if (onDelete) onDelete(reel.id)
    else router.replace('/reels')
    router.refresh()
  }

  return (
    <article className="relative grid min-w-0 items-end gap-2 md:grid-cols-[1fr_auto]">
      <div
        ref={handleReady}
        className="min-w-0 bg-black md:rounded-lg [&_video]:aspect-[9/16] [&_video]:max-h-[calc(100dvh-232px)] md:[&_video]:max-h-[calc(100dvh-170px)]"
      >
        {ready && <MediaView mediaId={reel.mediaId} kind="VIDEO" alt={reel.caption || 'Reel'} />}
      </div>
      <div className="absolute right-2 bottom-16 row-start-1 row-end-2 flex flex-col items-center gap-2 rounded-lg bg-black/50 text-primary-foreground md:static md:col-start-2 md:bg-transparent md:text-foreground">
        <LikeButton
          id={reel.id}
          type="REEL"
          initialLiked={reel.liked}
          likeCount={reel.likeCount}
          onUnavailable={handleRemove}
        />
        <BookmarkButton
          id={reel.id}
          type="REEL"
          initialSaved={reel.saved}
          onUnavailable={handleRemove}
        />
        {isOwner && <DeleteDialog id={reel.id} type="REEL" onDeleted={handleRemove} />}
      </div>
      <div className="grid min-w-0 gap-2 px-3 wrap-anywhere md:px-0">
        <Link
          className="flex items-center gap-2 font-semibold"
          href={'/profile/' + reel.author.username}
        >
          <StoryAvatar user={reel.author} />
          {reel.author.username}
        </Link>
        {reel.caption && <p className="whitespace-pre-wrap">{reel.caption}</p>}
      </div>
    </article>
  )
}
