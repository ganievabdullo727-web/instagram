import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import CreateStoryReel from '@/features/stories-reels/CreateStoryReel'

export default async function CreateStoryPage() {
  if (!(await getCurrentUser())) redirect('/login')
  return <CreateStoryReel purpose="STORY" />
}
