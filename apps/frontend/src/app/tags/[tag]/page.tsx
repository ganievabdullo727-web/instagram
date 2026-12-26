import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import ExploreGrid from '@/features/explore/ExploreGrid'
import { getTag } from '@/features/tags/tags.server'

interface TagPageProps {
  params: Promise<{ tag: string }>
}

export default async function TagPage({ params }: TagPageProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const tag = decodeURIComponent((await params).tag)
  const page = await getTag(tag)
  return (
    <main className="mx-auto flex w-full max-w-[1060px] flex-col gap-3 pt-3 pb-8 md:px-6 md:pt-6">
      <h1 className="px-4 text-xl font-semibold wrap-anywhere md:px-0">#{tag}</h1>
      <ExploreGrid key={tag} initialPage={page} saved={false} tag={tag} />
    </main>
  )
}
