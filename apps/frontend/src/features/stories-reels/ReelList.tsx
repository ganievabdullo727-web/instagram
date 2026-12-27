'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Clapperboard, Plus } from 'lucide-react'
import type { ReelPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { errorMessages } from '@/lib/error-messages'
import { useText } from '@/features/preferences/PreferencesProvider'
import ReelCard from './ReelCard'
import { getReelsPage } from './stories-reels.api'

interface ReelListProps {
  userId: string
  initialPage: ReelPage | null
}

export default function ReelList({ userId, initialPage }: ReelListProps) {
  const { t } = useText()
  const initial = {
    source: initialPage,
    items: initialPage?.items ?? [],
    cursor: initialPage?.nextCursor,
    error: !initialPage,
  }
  const [loaded, setLoaded] = useState(initial)
  const [loading, setLoading] = useState(false)
  if (loaded.source !== initialPage) setLoaded(initial)
  const { items, cursor, error } = loaded

  const handleLoadMore = async () => {
    if (loading) return
    setLoading(true)
    const page = await getReelsPage(cursor ?? undefined)
    setLoading(false)
    setLoaded((prev) => {
      const current = prev.source === initialPage ? prev : initial
      if (!page) return { ...current, error: true }
      const added = page.items.filter((el) => !current.items.find((item) => item.id === el.id))
      return {
        source: initialPage,
        items: [...current.items, ...added],
        cursor: page.nextCursor,
        error: false,
      }
    })
  }

  const handleDelete = (id: string) => {
    setLoaded((prev) => {
      const current = prev.source === initialPage ? prev : initial
      return { ...current, items: current.items.filter((el) => el.id !== id) }
    })
  }

  return (
    <section aria-label="Reels" className="relative">
      <Button
        asChild
        variant="secondary"
        size="icon"
        className="absolute top-3 left-3 z-10 size-11 rounded-full md:top-6 md:right-6 md:left-auto"
      >
        <Link href="/create/reel" aria-label={t('Создать Reel')}>
          <Plus className="size-5" />
        </Link>
      </Button>
      <div
        role="group"
        aria-label={t('Ролики')}
        tabIndex={0}
        className="h-[calc(100dvh-94px-env(safe-area-inset-bottom))] snap-y snap-mandatory overflow-y-auto overscroll-contain [scrollbar-width:none] focus-visible:ring-2 focus-visible:ring-ring md:h-dvh"
      >
        {items.map((el) => (
          <ReelCard
            key={el.id}
            reel={el}
            userId={userId}
            isOwner={el.author.id === userId}
            onDelete={handleDelete}
          />
        ))}
        {items.length === 0 && !error && (
          <div className="grid h-full place-content-center justify-items-center gap-4 px-4">
            <Clapperboard aria-hidden="true" className="size-16 rounded-full border p-4" />
            <p className="text-xl font-bold">{t('Пока нет Reels.')}</p>
          </div>
        )}
        {error && (
          <p role="alert" className="snap-start py-4 text-center text-destructive">
            {t(errorMessages.SERVER_ERROR)}
          </p>
        )}
        {(cursor || error) && (
          <Button
            variant="ghost"
            className="mx-auto flex h-11 snap-start"
            disabled={loading}
            onClick={handleLoadMore}
          >
            {loading && t('Загрузка…')}
            {!loading && t(error ? 'Повторить' : 'Показать ещё')}
          </Button>
        )}
      </div>
    </section>
  )
}
