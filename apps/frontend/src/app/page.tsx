import DiscoveryLayout from '@/features/interface/DiscoveryLayout'
import React, { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import FeedScreen from '@/features/feed/FeedScreen'

export default function Home() {
  return (
    <DiscoveryLayout className="px-3 pt-3 pb-12 md:px-4 md:pt-6">
      <h1 className="sr-only">Instagram</h1>
      <Suspense
        fallback={
          <div
            role="status"
            aria-label="Загрузка ленты"
            className="grid gap-3 rounded-2xl border p-3"
          >
            <Skeleton className="h-9 w-40" />
            <Skeleton className="aspect-4/3 w-full rounded-xl" />
          </div>
        }
      >
        <FeedScreen />
      </Suspense>
    </DiscoveryLayout>
  )
}
