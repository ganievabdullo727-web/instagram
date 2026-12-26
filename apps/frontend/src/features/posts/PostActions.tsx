'use client'

import Link from 'next/link'
import { Heart, MessageCircle, Send } from 'lucide-react'
import type { Post } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import BookmarkButton from '@/features/explore/BookmarkButton'
import PostLikes from '@/features/feed/PostLikes'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'

interface PostActionsProps {
  // Пост бо ҳолати ҳозира: лайк, шумораҳо, комментарий хомӯш ё не.
  post: Post
  saving: boolean
  onLike: () => void
  onShare: () => void
  onUnavailable: () => void
  onHideLikes: () => void
}

// Қатори тугмаҳо: лайк, комментарий, фиристодан, нигоҳ доштан.
export default function PostActions({
  post,
  saving,
  onLike,
  onShare,
  onUnavailable,
  onHideLikes,
}: PostActionsProps) {
  const { t } = useText()
  const { liked, likeCount, archived } = post

  return (
    <>
      <div className="flex items-center">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          aria-label={t(liked ? 'Больше не нравится' : 'Нравится')}
          aria-pressed={liked}
          disabled={saving || archived}
          onClick={onLike}
        >
          <Heart className={cn('size-6', liked && 'fill-like text-like')} />
        </Button>
        {likeCount !== null && (
          <PostLikes
            postId={post.id}
            count={likeCount}
            onUnavailable={onUnavailable}
            onHidden={onHideLikes}
          />
        )}
      </div>
      {!post.commentsDisabled && !archived && (
        <Button asChild variant="ghost" className="h-11 gap-2 px-1 tabular-nums md:h-9">
          <Link href={'/p/' + post.id + '#comments'} aria-label={t('Комментарии')}>
            <MessageCircle className="size-6" />
            {post.commentCount}
          </Link>
        </Button>
      )}
      <Button
        type="button"
        aria-label={t('Поделиться')}
        variant="ghost"
        size="icon"
        className="size-11 md:size-9"
        onClick={onShare}
      >
        <Send className="size-6" />
      </Button>
      {!archived && <BookmarkButton id={post.id} type="POST" initialSaved={post.saved} />}
    </>
  )
}
