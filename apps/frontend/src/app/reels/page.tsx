import DiscoveryLayout from '@/features/interface/DiscoveryLayout'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import ReelList from '@/features/stories-reels/ReelList'
import { getReels } from '@/features/stories-reels/stories-reels.server'

export default async function ReelsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const page = await getReels()
  return (
    <DiscoveryLayout className="md:py-4 xl:px-4">
      <h1 className="sr-only">Reels</h1>
      <ReelList key={user.id} userId={user.id} initialPage={page} />
    </DiscoveryLayout>
  )
}
