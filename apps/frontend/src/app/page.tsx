import { Suspense } from 'react'
import FeedLoading from '@/features/feed/FeedLoading'
import FeedScreen from '@/features/feed/FeedScreen'
import DiscoveryLayout from '@/features/interface/DiscoveryLayout'

export default function Home() {
  return (
    <DiscoveryLayout className="px-3 pt-3 pb-12 md:px-4 md:pt-6">
      <h1 className="sr-only">Instagram</h1>
      <Suspense fallback={<FeedLoading />}>
        <FeedScreen />
      </Suspense>
    </DiscoveryLayout>
  )
}
