import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import BookmarkButton from '@/features/explore/BookmarkButton'
import MediaView from '@/features/media/MediaView'
import { getReel } from '@/features/stories-reels/stories-reels.server'

type ReelPageProps = { params: Promise<{ reelId: string }> }

export default async function ReelPage({ params }: ReelPageProps) {
  const { reelId } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const reel = await getReel(reelId)
  if (!reel) notFound()

  return (
    <main className="mx-auto w-full max-w-[520px] md:py-6">
      <h1 className="sr-only">Reel</h1>
      <article className="grid min-w-0 items-end gap-2 md:grid-cols-[1fr_auto]">
        <div className="min-w-0 [&_video]:max-h-[75dvh]">
          <MediaView mediaId={reel.mediaId} kind="VIDEO" alt={reel.caption || 'Reel'} />
        </div>
        <div className="flex min-w-0 items-center gap-3 px-3 md:contents">
          <div className="min-w-0 flex-1 wrap-anywhere md:row-start-2">
            <Link className="font-semibold" href={'/profile/' + reel.author.username}>
              {reel.author.username}
            </Link>
            {reel.caption && <p className="whitespace-pre-wrap">{reel.caption}</p>}
          </div>
          <BookmarkButton id={reel.id} type="REEL" initialSaved={reel.saved} />
        </div>
      </article>
    </main>
  )
}
