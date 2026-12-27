'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { CommentPage, Post, UpdatePostInput } from '@instagram/shared'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { togglePostLike } from '@/features/feed/feed.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import ReportMenu from '@/features/safety/ReportMenu'
import DialogShare from '@/features/share/DialogShare'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import PostActions from './PostActions'
import PostComments from './PostComments'
import PostHeader from './PostHeader'
import PostMedia from './PostMedia'
import PostMenu from './PostMenu'
import { getPostDetails, updatePost } from './posts.api'
import PostText from './PostText'
import { usePostDetails } from './usePostDetails'

interface PostCardProps {
  post: Post
  single: boolean
  isOwner?: boolean
  userId?: string
  initialComments?: CommentPage | null
}

export default function PostCard(props: PostCardProps) {
  const { post, single, isOwner, userId, initialComments } = props
  const router = useRouter()
  const { t } = useText()
  const [ready, setReady] = useState(false)
  const [sharing, setSharing] = useState<{ link?: string } | null>(null)
  const { details, error, unavailable, setError, setUnavailable, ...handlers } =
    usePostDetails(post)
  const { handleChange, handleCount, handleAccessError, handleCommentError } = handlers
  const [saving, setSaving] = useState(false)
  const [showHeart, setShowHeart] = useState(false)
  const { liked, likeCount, commentsDisabled, caption } = details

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
    handleChange({ liked: !liked, likeCount: likeCount === null ? null : likeCount + change })
  }

  const handleSave = async (input: UpdatePostInput) => {
    const code = await updatePost(post.id, input)
    if (code) return code
    handleChange(input)
    setError('')
    if (input.commentsDisabled === false) {
      // Вақте комментарий хомӯш буд, сервер шумораашро намедод.
      const result = await getPostDetails(post.id)
      if (typeof result === 'string') {
        handleAccessError(result)
        setError(errorMessages[result])
      } else {
        handleChange(result)
      }
    }
    router.refresh()
  }

  if (unavailable)
    return (
      <p role="alert" className="p-4 text-destructive">
        {t(errorMessages.NOT_FOUND)}
      </p>
    )

  return (
    <Card
      role="article"
      className={cn(
        'min-w-0 gap-3 bg-background text-foreground ring-0',
        single
          ? 'rounded-none border-b pt-0 pb-6 md:grid md:grid-cols-[minmax(0,1fr)_minmax(335px,40%)] md:grid-rows-[auto_1fr_auto] md:gap-0 md:rounded-lg md:border md:pb-0'
          : 'gap-2 rounded-none border-b py-0 pb-4',
      )}
    >
      {/* Автор ва меню */}
      <CardHeader
        className={cn(
          'flex min-w-0 items-center gap-3',
          single ? 'px-3 md:col-start-2 md:row-start-1 md:border-b md:p-4' : 'px-0',
        )}
      >
        <PostHeader post={post} single={single} ready={ready} />
        {isOwner && (
          <PostMenu post={details} onSave={handleSave} onShare={(link) => setSharing({ link })} />
        )}
        {!isOwner && userId && <ReportMenu type="POST" id={post.id} />}
      </CardHeader>
      {/* Файлҳо */}
      <CardContent
        ref={(el) => {
          if (el && !ready) setReady(true)
        }}
        className={cn(
          'relative min-w-0 bg-muted px-0',
          single
            ? 'md:col-start-1 md:row-span-3 md:row-start-1 md:flex md:flex-col md:justify-center md:border-r md:[&_img]:rounded-none'
            : 'overflow-hidden rounded-lg',
        )}
      >
        <PostMedia
          post={details}
          single={single}
          ready={ready}
          showHeart={showHeart}
          onLike={() => handleLike(true)}
          onHeartEnd={() => setShowHeart(false)}
        />
      </CardContent>
      {/* Тугмаҳо */}
      <div
        className={cn(
          'flex items-center',
          single ? 'gap-4 px-3 md:col-start-2 md:row-start-3 md:border-t md:px-4 md:py-3' : 'gap-2',
        )}
      >
        <PostActions
          post={details}
          saving={saving}
          onLike={() => handleLike()}
          onShare={() => setSharing({})}
          onUnavailable={() => setUnavailable(true)}
          onHideLikes={() => {
            handleChange({ likeCount: null })
            setError(errorMessages.FORBIDDEN)
          }}
        />
      </div>
      {sharing && (
        <DialogShare
          content={{ postId: post.id }}
          path={'/p/' + post.id}
          userId={userId}
          initialLink={sharing.link}
          onClose={() => setSharing(null)}
        />
      )}
      {/* Матн ва комментарийҳо */}
      {(single || caption || error) && (
        <div
          className={cn(
            'min-w-0 space-y-3 text-sm',
            single
              ? 'px-3 md:col-start-2 md:row-start-2 md:max-h-[55dvh] md:overflow-y-auto md:p-4'
              : 'px-1',
          )}
        >
          <PostText caption={caption} error={error} />
          {single && userId && !post.archived && !commentsDisabled && (
            <PostComments
              postId={post.id}
              userId={userId}
              initialPage={initialComments}
              onCount={handleCount}
              onAccessError={handleCommentError}
            />
          )}
        </div>
      )}
    </Card>
  )
}
