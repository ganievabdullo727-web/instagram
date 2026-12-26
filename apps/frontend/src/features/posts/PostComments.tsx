'use client'

import type { CommentPage, ErrorCode } from '@instagram/shared'
import { Skeleton } from '@/components/ui/skeleton'
import CommentList from '@/features/feed/CommentList'
import { useText } from '@/features/preferences/PreferencesProvider'

interface PostCommentsProps {
  postId: string
  userId: string
  // undefined — ҳанӯз меояд, null — хато.
  initialPage?: CommentPage | null
  onCount: (change: number) => void
  onAccessError: (code: ErrorCode) => void
}

export default function PostComments(props: PostCommentsProps) {
  const { postId, userId, initialPage, onCount, onAccessError } = props
  const { t } = useText()
  return (
    <section id="comments" aria-label={t('Комментарии')} className="scroll-mt-14">
      {initialPage === undefined && <Skeleton className="h-12 w-full" />}
      {initialPage !== undefined && (
        <CommentList
          type="POST"
          id={postId}
          initialPage={initialPage}
          userId={userId}
          onCount={onCount}
          onAccessError={onAccessError}
        />
      )}
    </section>
  )
}
