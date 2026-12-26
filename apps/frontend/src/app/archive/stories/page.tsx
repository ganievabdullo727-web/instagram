import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import { getStoryArchive } from '@/features/stories-reels/stories-reels.server'
import StoryArchive from '@/features/stories-reels/StoryArchive'
import T from '@/features/preferences/T'

export default async function StoryArchivePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const page = await getStoryArchive()
  return (
    <main className="mx-auto flex w-full max-w-[935px] flex-col gap-4 py-4 md:py-8">
      <header className="grid gap-1 px-4 md:px-0">
        <h1 className="text-xl font-semibold">
          <T text="Архив историй" />
        </h1>
        <p className="text-muted-foreground">
          <T text="Видно только вам" />
        </p>
      </header>
      <StoryArchive key={user.id} initialPage={page} />
    </main>
  )
}
