'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ArrowUpRight, Heart, MessageCircle, Send } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { CommentPage, ErrorCode, Post, UpdatePostInput } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import { getCommentsPage, togglePostLike } from '@/features/feed/feed.api'
import BookmarkButton from '@/features/explore/BookmarkButton'
import PostLikes from '@/features/feed/PostLikes'
import CommentList from '@/features/feed/CommentList'
import PostCarousel from './PostCarousel'
import { getMediaUrl } from '@/features/media/media.api'
import { cn } from '@/lib/utils'
import { getPostDetails, updatePost } from './posts.api'
import PostMenu from './PostMenu'
import DialogSharePost from './DialogSharePost'

interface PostCardProps {
  post: Post
  single: boolean
  isOwner?: boolean
  userId?: string
  initialComments?: CommentPage | null
}

export default function PostCard({
  post,
  single,
  isOwner,
  userId,
  initialComments,
}: PostCardProps) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [sharing, setSharing] = useState<{ link?: string } | null>(null)
  const [details, setDetails] = useState({ source: post, value: post })
  const [reaction, setReaction] = useState({ post, liked: post.liked, likeCount: post.likeCount })
  const [saving, setSaving] = useState(false)
  const [showHeart, setShowHeart] = useState(false)
  const [unavailable, setUnavailable] = useState(false)
  const [error, setError] = useState('')
  const { liked, likeCount } = reaction.post === post ? reaction : post
  const current = details.source === post ? details.value : post
  const { commentsDisabled, caption, commentCount } = current

  const handleAccessError = (code: ErrorCode) => {
    if (code === 'NOT_FOUND' || code === 'UNAUTHORIZED' || code === 'FORBIDDEN')
      setUnavailable(true)
    if (code === 'COMMENTS_DISABLED') {
      setDetails({ source: post, value: { ...current, commentsDisabled: true } })
      setError(errorMessages[code])
    }
  }

  const handleCommentError = async (code: ErrorCode) => {
    if (code !== 'NOT_FOUND') return handleAccessError(code)
    // Исчезнуть мог только комментарий. Не теряем черновик доступной публикации.
    const result = await getCommentsPage(post.id)
    if (typeof result === 'string') handleAccessError(result)
  }

  const handleCount = (change: number) => {
    setDetails((prev) => {
      const value = prev.source === post ? prev.value : post
      const count = Math.max(0, value.commentCount + change)
      return { source: post, value: { ...value, commentCount: count } }
    })
  }

  const handleLike = async (doubleTap = false) => {
    if (saving || post.archived) return
    if (doubleTap && liked) return setShowHeart(true)
    setSaving(true)
    setError('')
    const code = await togglePostLike(post.id, liked)
    setSaving(false)
    if (code) {
      handleAccessError(code)
      return setError(errorMessages[code])
    }
    setShowHeart(doubleTap)
    const change = liked ? -1 : 1
    setReaction({ post, liked: !liked, likeCount: likeCount === null ? null : likeCount + change })
  }

  const handleSave = async (input: UpdatePostInput) => {
    const code = await updatePost(post.id, input)
    if (code) return code

    setDetails({ source: post, value: { ...current, ...input } })
    setError('')
    if (input.commentsDisabled === false) {
      // Пока обсуждение было выключено, сервер не показывал число комментариев.
      const result = await getPostDetails(post.id)
      if (typeof result === 'string') {
        handleAccessError(result)
        setError(errorMessages[result])
      } else {
        setDetails({ source: post, value: result })
      }
    }
    router.refresh()
  }

  const handleReady = (element: HTMLDivElement | null) => {
    // Фото может загрузиться до того, как React подключит обработчик MediaView.
    if (element && !ready) setReady(true)
  }

  if (unavailable)
    return (
      <p role="alert" className="p-4 text-destructive">
        {errorMessages.NOT_FOUND}
      </p>
    )

  return (
    <Card
      role="article"
      className={cn(
        'min-w-0 gap-3 bg-background text-foreground ring-0',
        single
          ? 'rounded-none border-b pt-0 pb-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(335px,40%)] md:grid-rows-[auto_1fr_auto] md:gap-0 md:rounded-lg md:border md:pb-0'
          : 'gap-2 rounded-2xl border p-3',
      )}
    >
      {/* Автор */}
      <CardHeader
        className={cn(
          'flex min-w-0 items-center gap-3',
          single ? 'px-3 md:col-start-2 md:row-start-1 md:border-b md:p-4' : 'px-0',
        )}
      >
        <Avatar className="size-9">
          {post.author.avatarId && <AvatarImage src={getMediaUrl(post.author.avatarId)} alt="" />}
          <AvatarFallback>{post.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{post.author.username}</p>
          <time dateTime={post.createdAt} className="text-xs text-muted-foreground">
            {ready &&
              new Date(post.createdAt).toLocaleString(document.documentElement.lang || undefined)}
          </time>
        </div>
        {isOwner && (
          <PostMenu post={current} onSave={handleSave} onShare={(link) => setSharing({ link })} />
        )}
        {!single && (
          <Button asChild size="icon" variant="ghost" className="size-11 shrink-0 md:size-9">
            <Link href={'/p/' + post.id} aria-label="Открыть пост">
              <ArrowUpRight aria-hidden="true" className="size-5" />
            </Link>
          </Button>
        )}
      </CardHeader>
      {/* Медиа */}
      <CardContent
        ref={handleReady}
        className={cn(
          'relative min-w-0 bg-muted px-0',
          single
            ? 'md:col-start-1 md:row-span-3 md:row-start-1 md:flex md:flex-col md:justify-center md:border-r md:[&_img]:rounded-none'
            : 'overflow-hidden rounded-xl',
        )}
      >
        {ready ? (
          <PostCarousel
            media={post.media}
            alt={caption || 'Публикация ' + post.author.username}
            onDoubleLike={post.archived ? undefined : () => handleLike(true)}
            inFeed={!single}
          />
        ) : (
          <Skeleton
            className={cn('w-full rounded-none', single ? 'aspect-square' : 'aspect-4/3')}
          />
        )}
        {showHeart && (
          <Heart
            aria-hidden="true"
            onAnimationEnd={() => setShowHeart(false)}
            className="pointer-events-none absolute inset-0 m-auto size-24 animate-in fill-like text-like zoom-in duration-500"
          />
        )}
      </CardContent>
      {/* Счётчики и отправка публикации */}
      <div
        className={cn(
          'flex items-center',
          single ? 'gap-4 px-3 md:col-start-2 md:row-start-3 md:border-t md:px-4 md:py-3' : 'gap-2',
        )}
      >
        <div className="flex items-center">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:size-9"
            aria-label={liked ? 'Больше не нравится' : 'Нравится'}
            aria-pressed={liked}
            disabled={saving || post.archived}
            onClick={() => handleLike()}
          >
            <Heart className={cn('size-6', liked && 'fill-like text-like')} />
          </Button>
          {likeCount !== null && (
            <PostLikes
              postId={post.id}
              count={likeCount}
              onUnavailable={() => setUnavailable(true)}
              onHidden={() => {
                setReaction({ post, liked, likeCount: null })
                setError(errorMessages.FORBIDDEN)
              }}
            />
          )}
        </div>
        {!commentsDisabled && !post.archived && (
          <Button asChild variant="ghost" className="h-11 gap-2 px-1 md:h-9">
            <Link href={'/p/' + post.id + '#comments'} aria-label="Комментарии">
              <MessageCircle className="size-6" />
              {commentCount}
            </Link>
          </Button>
        )}
        <Button
          type="button"
          aria-label="Поделиться"
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          onClick={() => setSharing({})}
        >
          <Send className="size-6" />
        </Button>
        {!post.archived && <BookmarkButton id={post.id} type="POST" initialSaved={post.saved} />}
      </div>
      {sharing && (
        <DialogSharePost
          postId={post.id}
          userId={userId}
          initialLink={sharing.link}
          onClose={() => setSharing(null)}
        />
      )}

      {/* Подпись и обсуждение */}
      {(single || caption || error) && (
        <div
          className={cn(
            'min-w-0 space-y-3 text-sm',
            single
              ? 'px-3 md:col-start-2 md:row-start-2 md:max-h-[55dvh] md:overflow-y-auto md:p-4'
              : 'px-1',
          )}
        >
          {caption && <p className="wrap-anywhere whitespace-pre-wrap">{caption}</p>}
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          {single && userId && !post.archived && !commentsDisabled && (
            <section id="comments" aria-label="Комментарии" className="scroll-mt-14">
              {initialComments === undefined ? (
                <Skeleton className="h-12 w-full" />
              ) : (
                <CommentList
                  postId={post.id}
                  initialPage={initialComments}
                  userId={userId}
                  onCount={handleCount}
                  onAccessError={handleCommentError}
                />
              )}
            </section>
          )}
        </div>
      )}
    </Card>
  )
}
