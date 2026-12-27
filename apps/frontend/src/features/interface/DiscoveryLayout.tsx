import { Suspense, type ReactNode } from 'react'
import { cn } from '@/lib/utils'
import FeaturedCreators from './FeaturedCreators'

export default function DiscoveryLayout({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <main
      className={cn(
        'mx-auto w-full max-w-[34rem] lg:grid lg:max-w-[57rem] lg:grid-cols-[minmax(0,34rem)_minmax(13rem,19rem)] lg:items-start lg:justify-center lg:gap-10 xl:gap-16',
        className,
      )}
    >
      <div className="min-w-0">{children}</div>
      <Suspense>
        <FeaturedCreators />
      </Suspense>
    </main>
  )
}
