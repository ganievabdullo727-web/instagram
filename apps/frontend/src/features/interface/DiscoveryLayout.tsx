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
  const showCreators = process.env.TEAM_PREVIEW_DEMO === '1'

  return (
    <main
      className={cn(
        'mx-auto w-full max-w-[34rem]',
        showCreators &&
          'lg:mr-auto lg:ml-8 lg:grid lg:w-[calc(100%-4rem)] lg:max-w-[54rem] lg:grid-cols-[minmax(0,34rem)_minmax(12rem,15rem)] lg:items-start lg:gap-6',
        className,
      )}
    >
      <div className="min-w-0">{children}</div>
      {showCreators && (
        <Suspense>
          <FeaturedCreators />
        </Suspense>
      )}
    </main>
  )
}
