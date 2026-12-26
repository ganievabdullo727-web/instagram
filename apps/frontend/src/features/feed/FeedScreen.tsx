import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import { getStoryAuthors } from '@/features/stories-reels/stories-reels.server'
import StoryRail from '@/features/stories-reels/StoryRail'
import { getLives } from '@/features/live/live.server'
import { getFeed } from './feed.server'
import FeedList from './FeedList'

export default async function FeedScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const authors = await getStoryAuthors()
  const lives = await getLives()
  const feed = await getFeed()
  return (
    <>
      <StoryRail user={user} authors={authors} lives={lives} />
      <FeedList key={user.id} initialPage={feed} userId={user.id} />
    </>
  )
}
