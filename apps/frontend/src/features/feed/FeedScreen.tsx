import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import { getFeed } from './feed.server'
import FeedList from './FeedList'

export default async function FeedScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const feed = await getFeed()
  return <FeedList key={user.id} initialPage={feed} userId={user.id} />
}
