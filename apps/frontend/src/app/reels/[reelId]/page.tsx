import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import ReelCard from '@/features/stories-reels/ReelCard'
import { getReel } from '@/features/stories-reels/stories-reels.server'

interface ReelPageProps {
  params: Promise<{ reelId: string }>
}

export default async function ReelPage({ params }: ReelPageProps) {
  const { reelId } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const reel = await getReel(reelId)
  if (!reel) notFound()
  return (
    <main className="mx-auto w-full max-w-[540px] md:py-4">
      <h1 className="sr-only">Reel</h1>
      <ReelCard key={reel.id} reel={reel} isOwner={reel.author.id === user.id} />
    </main>
  )
}
