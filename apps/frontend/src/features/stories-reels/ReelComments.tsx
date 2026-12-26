'use client'

import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import type { CommentPage, ErrorCode, Reel } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import CommentList from '@/features/feed/CommentList'
import { getCommentsPage } from '@/features/feed/comments.api'
import { useText } from '@/features/preferences/PreferencesProvider'

interface ReelCommentsProps {
  reel: Reel
  userId: string
  onUnavailable: () => void
}

// Тугмаи комментарий ва равзана. Рӯйхатро танҳо баъди кушодан мегирем.
export default function ReelComments({ reel, userId, onUnavailable }: ReelCommentsProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<CommentPage | null>()
  const [count, setCount] = useState(reel.commentCount)

  const handleOpen = async () => {
    setOpen(true)
    setPage(undefined)
    const result = await getCommentsPage('REEL', reel.id)
    if (result === 'NOT_FOUND') return onUnavailable()
    setPage(typeof result === 'string' ? null : result)
  }

  const handleAccessError = async (code: ErrorCode) => {
    if (code !== 'NOT_FOUND') return
    // Шояд танҳо комментарий нест шуд. Худи Reel ҳастӣ ё не — мепурсем.
    const result = await getCommentsPage('REEL', reel.id)
    if (result === 'NOT_FOUND') onUnavailable()
  }

  return (
    <>
      <div className="grid justify-items-center">
        <Button
          variant="ghost"
          size="icon"
          className="size-11"
          aria-label={t('Комментарии')}
          onClick={handleOpen}
        >
          <MessageCircle className="size-6" />
        </Button>
        <span className="text-xs tabular-nums">{count}</span>
      </div>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="top-auto bottom-0 flex h-[75dvh] max-w-full translate-y-0 flex-col gap-0 rounded-b-none p-0 sm:top-1/2 sm:bottom-auto sm:h-[70dvh] sm:max-w-md sm:-translate-y-1/2 sm:rounded-b-xl">
          <DialogHeader className="border-b p-4">
            <DialogTitle className="text-center">{t('Комментарии')}</DialogTitle>
            <DialogDescription className="sr-only">
              {t('Обсуждение Reel от {name}', { name: reel.author.username })}
            </DialogDescription>
          </DialogHeader>
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {page === undefined ? (
              <Skeleton className="h-24 w-full" />
            ) : (
              <CommentList
                type="REEL"
                id={reel.id}
                userId={userId}
                initialPage={page}
                onCount={(change) => setCount((prev) => Math.max(0, prev + change))}
                onAccessError={handleAccessError}
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
