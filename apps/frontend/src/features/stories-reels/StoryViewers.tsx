'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Users } from 'lucide-react'
import type { UserCardPage } from '@instagram/shared'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { getStoryViewersPage } from './stories-reels.api'
import StoryAvatar from './StoryAvatar'

interface StoryViewersProps {
  storyId: string
  onPause?: (open: boolean) => void
}

export default function StoryViewers({ storyId, onPause }: StoryViewersProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [page, setPage] = useState<UserCardPage | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  const handleLoad = async (cursor?: string) => {
    if (loading) return
    if (!cursor) setPage(null)
    setOpen(true)
    onPause?.(true)
    setLoading(true)
    setError(false)
    const result = await getStoryViewersPage(storyId, cursor)
    setLoading(false)
    if (!result) return setError(true)
    setPage((prev) => {
      if (!cursor || !prev) return result
      const added = result.items.filter((el) => !prev.items.find((item) => item.id === el.id))
      return { items: [...prev.items, ...added], nextCursor: result.nextCursor }
    })
  }

  return (
    <>
      <Button variant="ghost" className="h-11" disabled={loading} onClick={() => handleLoad()}>
        <Users /> {t('Кто посмотрел')}
      </Button>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          setOpen(value)
          onPause?.(value)
        }}
      >
        <DialogContent className="max-h-[75dvh] overflow-y-auto sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="text-center">{t('Кто посмотрел')}</DialogTitle>
            <DialogDescription className="sr-only">{t('Зрители вашей истории')}</DialogDescription>
          </DialogHeader>
          {page?.items.map((el) => (
            <Link key={el.id} href={'/profile/' + el.username} className="flex items-center gap-3">
              <StoryAvatar user={el} />
              <span className="min-w-0 truncate font-semibold">{el.username}</span>
            </Link>
          ))}
          {page?.items.length === 0 && <p>{t('Пока нет просмотров.')}</p>}
          {loading && <p role="status">{t('Загрузка…')}</p>}
          {error && (
            <p role="alert" className="text-destructive">
              {t(errorMessages.SERVER_ERROR)}
            </p>
          )}
          {(error || page?.nextCursor) && (
            <Button
              variant="ghost"
              disabled={loading}
              onClick={() => handleLoad(page?.nextCursor ?? undefined)}
            >
              {t(error ? 'Повторить' : 'Показать ещё')}
            </Button>
          )}
        </DialogContent>
      </Dialog>
    </>
  )
}
