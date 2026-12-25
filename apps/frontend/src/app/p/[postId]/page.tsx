import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import { getComments } from '@/features/feed/feed.server'
import PostList from '@/features/posts/PostList'
import { getPost } from '@/features/posts/posts.server'

export default async function PostPage({ params }: { params: Promise<{ postId: string }> }) {
  const { postId } = await params
  const user = await getCurrentUser()
  if (!user) redirect('/login')

  const post = await getPost(postId)
  if (!post) notFound()
  const comments = post.commentsDisabled || post.archived ? undefined : await getComments(postId)
  return <PostList posts={[post]} userId={user.id} single initialComments={comments} />
}
