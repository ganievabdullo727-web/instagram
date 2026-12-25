'use client'

import { useState } from 'react'
import type { Comment, ErrorCode } from '@instagram/shared'
import { Heart, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { getMediaUrl } from '@/features/media/media.api'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import { deleteComment, toggleCommentLike } from './feed.api'

interface CommentRowProps {
  comment: Comment
  userId: string
  onDelete: (id: string) => void
  onAccessError: (code: ErrorCode) => void
}

export default function CommentRow({ comment, userId, onDelete, onAccessError }: CommentRowProps) {
  const [liked, setLiked] = useState(comment.liked)
  const [likeCount, setLikeCount] = useState(comment.likeCount)
  const [confirm, setConfirm] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isOwner = comment.author.id === userId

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

  const handleDelete = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await deleteComment(comment.id)
    setSaving(false)
    if (code) {
      onAccessError(code)
      return setError(errorMessages[code])
    }
    onDelete(comment.id)
  }

  return (
    <>
      <div className="flex min-w-0 items-start gap-2">
        <Avatar className="size-8">
          {comment.author.avatarId && (
            <AvatarImage src={getMediaUrl(comment.author.avatarId)} alt="" />
          )}
          <AvatarFallback>{comment.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="wrap-anywhere whitespace-pre-wrap">
            <strong>{comment.author.username}</strong> {comment.text}
          </p>
          {likeCount > 0 && <p className="text-xs text-muted-foreground">Нравится · {likeCount}</p>}
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          disabled={saving}
          aria-label={liked ? 'Снять лайк с комментария' : 'Нравится комментарий'}
          aria-pressed={liked}
          onClick={handleLike}
        >
          <Heart className={cn('size-4', liked && 'fill-like text-like')} />
        </Button>
        {isOwner && (
          <Button
            variant="ghost"
            size="icon"
            aria-label="Удалить комментарий"
            className="size-11 md:size-9"
            disabled={saving}
            onClick={() => {
              setError('')
              setConfirm(true)
            }}
          >
            <Trash2 className="size-4" />
          </Button>
        )}
      </div>
      {!confirm && error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <AlertDialog open={confirm} onOpenChange={(open) => !saving && setConfirm(open)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Удалить комментарий?</AlertDialogTitle>
            <AlertDialogDescription>Восстановить текст не получится.</AlertDialogDescription>
          </AlertDialogHeader>
          {error && (
            <p role="alert" className="text-destructive">
              {error}
            </p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel disabled={saving}>Отмена</AlertDialogCancel>
            <Button variant="destructive" disabled={saving} onClick={handleDelete}>
              {saving ? 'Удаление…' : 'Удалить'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
