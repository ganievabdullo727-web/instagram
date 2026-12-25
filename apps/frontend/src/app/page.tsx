import React, { Suspense } from 'react'
import { Skeleton } from '@/components/ui/skeleton'
import FeedScreen from '@/features/feed/FeedScreen'

export default function Home() {
  return (
    <main className="mx-auto w-full max-w-[470px] pb-12 md:pt-6">
      <h1 className="sr-only">Instagram</h1>
      <Suspense
        fallback={
          <div role="status" aria-label="Загрузка ленты" className="grid gap-3 py-3">
            <Skeleton className="mx-3 h-9 w-40" />
            <Skeleton className="aspect-square w-full" />
          </div>
        }
      >
        <FeedScreen />
      </Suspense>
    </main>
  )
}
