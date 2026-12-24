import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import PostList from '@/features/posts/PostList'
import { getPost } from '@/features/posts/posts.server'

export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const post = await getPost(postId)
  if (!post) notFound()
  return <PostList posts={[post]} userId={user.id} single />
}
