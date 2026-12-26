'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { UserCardPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { getPostLikesPage } from './feed.api'

interface PostLikesProps {
  postId: string
  count: number
  onUnavailable: () => void
  onHidden: () => void
}

export default function PostLikes({ postId, count, onUnavailable, onHidden }: PostLikesProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<UserCardPage | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleLoad = async (cursor?: string) => {
    if (loading) return
    setOpen(true)
    setLoading(true)
    setError('')
    if (!cursor) setPage(null)
    const result = await getPostLikesPage(postId, cursor)
    setLoading(false)
    if (result === 'NOT_FOUND' || result === 'UNAUTHORIZED') return onUnavailable()
    if (result === 'FORBIDDEN') return onHidden()
    if (typeof result === 'string') return setError(errorMessages[result])
    setPage((prev) => {
      if (!prev || !cursor) return result
      return {
        items: [
          ...prev.items,
          ...result.items.filter((el) => !prev.items.find((item) => item.id === el.id)),
        ],
        nextCursor: result.nextCursor,
      }
    })
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        className="h-11 px-1 font-semibold md:h-9"
        aria-label={t('Отметки «Нравится»')}
        onClick={() => handleLoad()}
      >
        {count}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85dvh] max-w-[calc(100%-2rem)] gap-0 overflow-y-auto p-0 sm:max-w-[400px]">
          <DialogHeader className="border-b p-4">
            <DialogTitle className="text-center text-base">{t('Отметки «Нравится»')}</DialogTitle>
            <DialogDescription className="sr-only">
              {t('Кому понравилась публикация')}
            </DialogDescription>
          </DialogHeader>
          <div className="grid gap-3 p-4">
            {page?.items.map((el) => (
              <Link
                key={el.id}
                href={'/profile/' + el.username}
                className="flex min-h-11 min-w-0 items-center gap-3"
              >
                <UserAvatar user={el} className="size-11" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{el.username}</p>
                  <p className="truncate text-muted-foreground">{el.fullName}</p>
                </div>
              </Link>
            ))}
            {page?.items.length === 0 && (
              <p className="text-center text-muted-foreground">
                {t('Пока нет отметок «Нравится».')}
              </p>
            )}
            {loading && <p role="status">{t('Загрузка…')}</p>}
            {error && (
              <p role="alert" className="text-destructive">
                {t(error)}
              </p>
            )}
            {!loading && (error || page?.nextCursor) && (
              <Button variant="ghost" onClick={() => handleLoad(page?.nextCursor ?? undefined)}>
                {t(error ? 'Повторить' : 'Показать ещё')}
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  )
}
