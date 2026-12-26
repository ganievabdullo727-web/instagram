'use client'

import { useState } from 'react'
import type { Comment, CommentPage, ErrorCode } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import CommentForm from './CommentForm'
import CommentMore from './CommentMore'
import CommentRow from './CommentRow'
import ReplyButtons from './ReplyButtons'
import { getCommentsPage, getRepliesPage, type CommentType } from './comments.api'

interface CommentListProps {
  type: CommentType
  id: string
  userId: string
  initialPage?: CommentPage | null
  sourcePage?: CommentPage | null
  // parent ҳаст — ин рӯйхати ҷавобҳо ба ҳамон комментарий аст.
  parent?: Comment
  missing?: boolean
  onMissing?: () => void
  onCount: (change: number) => void
  onRepliesChanged?: (change: number) => void
  onAccessError: (code: ErrorCode) => void
}

export default function CommentList({
  type,
  id,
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
  const firstError = !parent && !initialPage ? errorMessages.SERVER_ERROR : ''
  const [source, setSource] = useState(sourcePage)
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [open, setOpen] = useState(!parent)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(firstError)
  const [missingIds, setMissingIds] = useState<string[]>([])
  // Аз сервер саҳифаи нав омад — рӯйхати кӯҳнаро намемонем.
  if (source !== sourcePage) {
    setSource(sourcePage)
    setItems(initialPage?.items ?? [])
    setCursor(initialPage?.nextCursor)
    setError(firstError)
    setMissingIds([])
  }
  const hasReplies = !!parent && parent.replyCount > items.length && cursor === undefined

  const handleMissing = (commentId: string) => {
    if (missingIds.includes(commentId)) return
    setMissingIds((prev) => [...prev, commentId])
    onRepliesChanged?.(-1)
    onCount(-1)
  }

  // Саҳифаи дигарро мегирем. Хато шуд — null.
  const loadPage = async (next?: string) => {
    setLoading(true)
    const result = parent
      ? await getRepliesPage(parent.id, next)
      : await getCommentsPage(type, id, next)
    setLoading(false)
    if (typeof result !== 'string') {
      setError('')
      setCursor(result.nextCursor)
      return result
    }
    if (result === 'NOT_FOUND' && parent) onMissing?.()
    onAccessError(result)
    setError(errorMessages[result])
    return null
  }

  const handleLoadMore = async () => {
    if (loading) return
    const page = await loadPage(cursor ?? undefined)
    if (!page) return
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => !prev.find((item) => item.id === el.id)),
    ])
  }

  const handleCreated = (comment: Comment) => {
    setItems((prev) => [comment, ...prev.filter((el) => el.id !== comment.id)])
    if (parent) setOpen(false)
    onRepliesChanged?.(1)
    onCount(1)
  }

  const handleDelete = async (commentId: string) => {
    const deleted = items.find((el) => el.id === commentId)
    setItems((prev) => prev.filter((el) => el.id !== commentId))
    onRepliesChanged?.((deleted?.replyCount ?? 0) - 1)
    onCount(-1)
    if (!deleted?.replyCount) return
    // Ҷавобҳо акнун ба ҳамин сатҳ баромаданд. Тартибашонро аз сервер мепурсем.
    setCursor(undefined)
    const page = await loadPage()
    if (page) setItems(page.items)
  }

  return (
    <div className="grid min-w-0 gap-2">
      {parent && (!missing || open) && (
        <ReplyButtons
          open={open}
          loading={loading}
          hasMore={!missing && hasReplies && !error}
          onToggle={() => setOpen(!open)}
          onLoad={handleLoadMore}
        />
      )}
      {items.map((el) => (
        <div key={el.id} className="min-w-0">
          {!missingIds.includes(el.id) && (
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
          <div className={parent ? '' : 'pl-10'}>
            <CommentList
              type={type}
              id={id}
              userId={userId}
              sourcePage={sourcePage}
              parent={el}
              missing={missingIds.includes(el.id)}
              onMissing={() => handleMissing(el.id)}
              onAccessError={onAccessError}
              onCount={onCount}
              onRepliesChanged={(change) =>
                setItems((prev) =>
                  prev.map((item) =>
                    item.id === el.id ? { ...item, replyCount: item.replyCount + change } : item,
                  ),
                )
              }
            />
          </div>
        </div>
      ))}
      <CommentMore
        empty={!parent && items.length === 0}
        error={error}
        hasMore={!!cursor}
        loading={loading}
        onLoad={handleLoadMore}
      />
      {open && (
        <CommentForm
          type={type}
          id={id}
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
