import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getText } from '@/features/preferences/preferences.server'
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
  const t = await getText()
  return (
    <main className="relative">
      <h1 className="sr-only">Reel</h1>
      <Button
        asChild
        variant="secondary"
        className="absolute top-3 left-3 z-10 h-11 rounded-full md:top-6 md:left-6 md:h-9"
      >
        <Link href="/reels">
          <ArrowLeft aria-hidden="true" />
          {t('Все Reels')}
        </Link>
      </Button>
      <div className="h-[calc(100dvh-94px-env(safe-area-inset-bottom))] md:h-dvh">
        <ReelCard key={reel.id} reel={reel} userId={user.id} isOwner={reel.author.id === user.id} />
      </div>
    </main>
  )
}
