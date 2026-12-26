'use client'

import { useState } from 'react'
import type { Comment, CommentPage, ErrorCode } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import { getCommentsPage, getRepliesPage } from './feed.api'
import CommentForm from './CommentForm'
import CommentRow from './CommentRow'

interface CommentListProps {
  postId: string
  userId: string
  initialPage?: CommentPage | null
  sourcePage?: CommentPage | null
  parent?: Comment
  missing?: boolean
  onMissing?: () => void
  onCount: (change: number) => void
  onRepliesChanged?: (change: number) => void
  onAccessError: (code: ErrorCode) => void
}

export default function CommentList({
  postId,
  userId,
  initialPage,
  sourcePage = initialPage,
  parent,
  missing,
  onMissing,
  onCount,
  onAccessError,
  onRepliesChanged,
}: CommentListProps) {
  const [source, setSource] = useState(sourcePage)
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [open, setOpen] = useState(!parent)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(!parent && !initialPage ? errorMessages.SERVER_ERROR : '')
  const [missingIds, setMissingIds] = useState<string[]>([])
  if (source !== sourcePage) {
    setSource(sourcePage)
    setItems(initialPage?.items ?? [])
    setCursor(initialPage?.nextCursor)
    setError(!parent && !initialPage ? errorMessages.SERVER_ERROR : '')
    setMissingIds([])
  }
  const hasReplies = parent && parent.replyCount > items.length && cursor === undefined

  const handleMissing = (id: string) => {
    if (missingIds.find((el) => el === id) !== undefined) return
    setMissingIds((prev) => [...prev, id])
    onRepliesChanged?.(-1)
    onCount(-1)
  }

  const handleLoadMore = async () => {
    if (loading) return
    setLoading(true)
    const result = parent
      ? await getRepliesPage(parent.id, cursor ?? undefined)
      : await getCommentsPage(postId, cursor ?? undefined)
    setLoading(false)
    if (typeof result === 'string') {
      if (result === 'NOT_FOUND' && parent) onMissing?.()
      onAccessError(result)
      return setError(errorMessages[result])
    }
    setError('')
    setItems((prev) => [
      ...prev,
      ...result.items.filter((el) => !prev.find((item) => item.id === el.id)),
    ])
    setCursor(result.nextCursor)
  }

  const handleCreated = (comment: Comment) => {
    setItems((prev) => [comment, ...prev.filter((el) => el.id !== comment.id)])
    if (parent) setOpen(false)
    onRepliesChanged?.(1)
    onCount(1)
  }

  const handleDelete = async (id: string) => {
    const deleted = items.find((el) => el.id === id)
    setItems((prev) => prev.filter((el) => el.id !== id))
    onRepliesChanged?.((deleted?.replyCount ?? 0) - 1)
    onCount(-1)
    if (!deleted?.replyCount) return
    // Ответы теперь находятся на этом уровне. Повторно читаем их в порядке сервера.
    setCursor(undefined)
    setLoading(true)
    const result = parent ? await getRepliesPage(parent.id) : await getCommentsPage(postId)
    setLoading(false)
    if (typeof result === 'string') {
      onAccessError(result)
      return setError(errorMessages[result])
    }
    setError('')
    setItems(result.items)
    setCursor(result.nextCursor)
  }

  return (
    <div className="grid min-w-0 gap-2">
      {parent && (!missing || open) && (
        <div className="flex flex-wrap gap-x-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-11 px-1 text-xs text-muted-foreground md:h-8"
            onClick={() => setOpen(!open)}
          >
            {open ? 'Отмена' : 'Ответить'}
          </Button>
          {!missing && hasReplies && !error && (
            <Button
              variant="ghost"
              size="sm"
              className="h-11 px-1 text-xs text-muted-foreground md:h-8"
              disabled={loading}
              onClick={handleLoadMore}
            >
              {loading ? 'Загрузка…' : 'Показать ответы'}
            </Button>
          )}
        </div>
      )}
      {items.map((el) => {
        const isMissing = missingIds.find((item) => item === el.id) !== undefined
        return (
          <div key={el.id} className="min-w-0">
            {!isMissing && (
              <CommentRow
                comment={el}
                userId={userId}
                onAccessError={(code) => {
                  if (code === 'NOT_FOUND') handleMissing(el.id)
                  onAccessError(code)
                }}
                onDelete={handleDelete}
              />
            )}
            <div className={cn(!parent && 'pl-10')}>
              <CommentList
                postId={postId}
                userId={userId}
                sourcePage={sourcePage}
                parent={el}
                missing={isMissing}
                onMissing={() => handleMissing(el.id)}
                onAccessError={onAccessError}
                onCount={onCount}
                onRepliesChanged={(change) => {
                  setItems((prev) =>
                    prev.map((item) =>
                      item.id === el.id ? { ...item, replyCount: item.replyCount + change } : item,
                    ),
                  )
                }}
              />
            </div>
          </div>
        )
      })}
      {!parent && !error && items.length === 0 && (
        <p className="text-sm text-muted-foreground">Пока нет комментариев.</p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      {(cursor || error) && (
        <Button variant="ghost" disabled={loading} onClick={handleLoadMore}>
          {loading && 'Загрузка…'}
          {!loading && (error ? 'Повторить' : 'Показать ещё')}
        </Button>
      )}
      {open && (
        <CommentForm
          postId={postId}
          parentId={parent?.id}
          missing={missing}
          onCreated={handleCreated}
          onAccessError={(code) => {
            if (code === 'NOT_FOUND' && parent) onMissing?.()
            onAccessError(code)
          }}
        />
      )}
    </div>
  )
}
