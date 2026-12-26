import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import PostArchive from '@/features/posts/PostArchive'
import { getPostArchive } from '@/features/posts/posts.server'
import T from '@/features/preferences/T'

export default async function PostArchivePage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const page = await getPostArchive()

  return (
    <main className="mx-auto flex w-full max-w-[935px] flex-col gap-4 py-4 md:py-8">
      <header className="flex flex-col gap-1 px-4 md:px-0">
        <h1 className="text-xl font-semibold">
          <T text="Архив публикаций" />
        </h1>
        <p className="text-sm text-muted-foreground">
          <T text="Видно только вам" />
        </p>
      </header>
      <PostArchive key={user.id} initialPage={page} />
    </main>
  )
}
