'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Reel } from '@instagram/shared'
import BookmarkButton from '@/features/explore/BookmarkButton'
import RichText from '@/features/interface/RichText'
import ReportMenu from '@/features/safety/ReportMenu'
import ShareButton from '@/features/share/ShareButton'
import DeleteDialog from './DeleteDialog'
import LikeButton from './LikeButton'
import ReelComments from './ReelComments'
import ReelVideo from './ReelVideo'
import StoryAvatar from './StoryAvatar'

interface ReelCardProps {
  reel: Reel
  isOwner: boolean
  userId?: string
  onDelete?: (id: string) => void
}

export default function ReelCard({ reel, isOwner, userId, onDelete }: ReelCardProps) {
  const router = useRouter()

  const handleRemove = () => {
    if (onDelete) onDelete(reel.id)
    else router.replace('/reels')
    router.refresh()
  }

  return (
    <article className="relative mx-auto flex h-full w-full snap-start snap-always justify-center md:w-fit md:max-w-full md:gap-3 md:py-4">
      <div className="dark relative h-full min-w-0 flex-1 overflow-hidden bg-black text-foreground md:aspect-9/16 md:flex-none md:rounded-xl">
        <ReelVideo reel={reel} />
        {/* Муаллиф ва матн рӯи видео */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 grid gap-2 bg-linear-to-t from-background/80 to-transparent p-4 pt-16 pr-16 text-sm wrap-anywhere *:pointer-events-auto md:pr-4">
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
      </div>
      {/* Тугмаҳо: дар телефон рӯи видео, дар компютер паҳлӯяш */}
      <div className="flex flex-col items-center justify-end gap-2 max-md:absolute max-md:right-2 max-md:bottom-4 max-md:text-white">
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
    </article>
  )
}
