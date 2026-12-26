'use client'

import DialogEndFollow from '@/features/access/DialogEndFollow'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, X } from 'lucide-react'
import type { UserCardPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogClose } from '@/components/ui/dialog'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getFollowersPage, getFollowingPage } from './profile.api'

interface DialogFollowListProps {
  isOwner: boolean
  tab: string
  username: string
  list: 'followers' | 'following'
  initialPage: UserCardPage | null
}
export default function DialogFollowList({
  isOwner,
  username,
  list,
  initialPage,
  tab,
}: DialogFollowListProps) {
  const { t } = useText()
  const router = useRouter()
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(initialPage ? '' : 'Не удалось загрузить список.')
  const followers = list === 'followers'

  const handleLoadMore = async () => {
    setSaving(true)
    const page = followers
      ? await getFollowersPage(username, cursor ?? undefined)
      : await getFollowingPage(username, cursor ?? undefined)
    setSaving(false)
    if (!page) return setError('Не удалось загрузить список.')
    setError('')
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => prev.find((item) => item.id === el.id) === undefined),
    ])
    setCursor(page.nextCursor)
  }

  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) router.replace('/profile/' + username + (tab === 'reels' ? '?tab=reels' : ''))
      }}
    >
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="flex h-dvh max-w-full flex-col gap-0 rounded-none bg-background p-0 md:h-[480px] md:max-w-[450px] md:rounded-2xl"
      >
        {/* Заголовок */}
        <DialogTitle asChild>
          <h1
            aria-label={t(followers ? 'Подписчики' : 'Подписки') + ' ' + username}
            className="flex h-12 shrink-0 items-center justify-center border-b font-semibold"
          >
            {t(followers ? 'Подписчики' : 'Подписки')}
          </h1>
        </DialogTitle>
        <DialogClose asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('Закрыть')}
            className="absolute top-0.5 left-2 size-11"
          >
            <ChevronLeft className="size-6 md:hidden" />
            <X className="hidden size-6 md:block" />
          </Button>
        </DialogClose>
        {/* Список */}
        <div className="flex min-h-0 flex-col overflow-y-auto py-2">
          {items.map((el) => (
            <div key={el.id} className="flex items-center gap-2 pr-4">
              <Link
                href={'/profile/' + el.username}
                className="flex min-w-0 flex-1 items-center gap-3 px-4 py-2 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <UserAvatar user={el} className="size-11" />
                <div className="min-w-0">
                  <p className="truncate font-semibold">{el.username}</p>
                  <p className="truncate text-muted-foreground">{el.fullName}</p>
                </div>
              </Link>
              {followers && isOwner && (
                <DialogEndFollow
                  action="remove"
                  username={el.username}
                  userId={el.id}
                  onRemove={() => setItems((prev) => prev.filter((item) => item.id !== el.id))}
                />
              )}
            </div>
          ))}
          {items.length === 0 && !cursor && !error && (
            <p className="p-5 text-center">
              {t(followers ? 'Пока нет подписчиков.' : 'Пока нет подписок.')}
            </p>
          )}
          {error && (
            <p role="alert" className="p-3 text-center text-destructive">
              {t(error)}
            </p>
          )}
          {(cursor || error) && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11"
              onClick={handleLoadMore}
              disabled={saving}
            >
              {t(error ? 'Повторить' : 'Показать ещё')}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
