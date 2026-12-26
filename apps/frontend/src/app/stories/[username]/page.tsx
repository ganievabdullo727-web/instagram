import { notFound, redirect } from 'next/navigation'
import { errorMessages } from '@/lib/error-messages'
import { getCurrentUser } from '@/features/account/account.server'
import { getUserStories } from '@/features/stories-reels/stories-reels.server'
import StoryViewer from '@/features/stories-reels/StoryViewer'

interface StoryViewerPageProps {
  params: Promise<{ username: string }>
}

export default async function StoryViewerPage({ params }: StoryViewerPageProps) {
  const { username } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const stories = await getUserStories(username)
  if (!stories)
    return (
      <main className="p-4">
        <p role="alert" className="text-destructive">
          {errorMessages.SERVER_ERROR}
        </p>
      </main>
    )
  if (!stories.length) notFound()
  return <StoryViewer key={username} stories={stories} isOwner={user.id === stories[0].author.id} />
}
