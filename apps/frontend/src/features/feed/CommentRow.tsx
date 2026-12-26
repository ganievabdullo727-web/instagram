'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Comment, ErrorCode } from '@instagram/shared'
import { Heart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import RichText from '@/features/interface/RichText'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import ReportMenu from '@/features/safety/ReportMenu'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import DialogDeleteComment from './DialogDeleteComment'
import { toggleCommentLike } from './comments.api'

interface CommentRowProps {
  comment: Comment
  userId: string
  onDelete: (id: string) => void
  onAccessError: (code: ErrorCode) => void
}

export default function CommentRow({ comment, userId, onDelete, onAccessError }: CommentRowProps) {
  const { t } = useText()
  const [liked, setLiked] = useState(comment.liked)
  const [likeCount, setLikeCount] = useState(comment.likeCount)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { author } = comment

  const handleLike = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await toggleCommentLike(comment.id, liked)
    setSaving(false)
    if (code) {
      onAccessError(code)
      return setError(errorMessages[code])
    }
    setLiked(!liked)
    setLikeCount((prev) => (liked ? prev - 1 : prev + 1))
  }

  return (
    <>
      <div className="flex min-w-0 items-start gap-2">
        <UserAvatar user={author} className="mt-1 size-8" />
        <div className="min-w-0 flex-1 pt-1">
          <p className="wrap-anywhere whitespace-pre-wrap">
            <Link href={'/profile/' + author.username} className="font-semibold hover:underline">
              {author.username}
            </Link>{' '}
            <RichText text={comment.text} />
          </p>
          {likeCount > 0 && (
            <p className="text-xs text-muted-foreground tabular-nums">
              {t('Нравится: {count}', { count: likeCount })}
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          disabled={saving}
          aria-label={t(liked ? 'Снять лайк с комментария' : 'Нравится комментарий')}
          aria-pressed={liked}
          onClick={handleLike}
        >
          <Heart className={cn('size-4', liked && 'fill-like text-like')} />
        </Button>
        {author.id === userId && (
          <DialogDeleteComment
            commentId={comment.id}
            onDeleted={() => onDelete(comment.id)}
            onAccessError={onAccessError}
          />
        )}
        {author.id !== userId && <ReportMenu type="COMMENT" id={comment.id} />}
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </>
  )
}
