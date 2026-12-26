import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import CreatePostPage from '@/features/posts/CreatePostPage'

export default async function Page() {
  if (!(await getCurrentUser())) redirect('/login')
  return <CreatePostPage />
}
