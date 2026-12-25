'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { ReelPage } from '@instagram/shared'
import { errorMessages } from '@/lib/error-messages'
import { Button } from '@/components/ui/button'
import ReelCard from './ReelCard'
import { getReelsPage } from './stories-reels.api'

interface ReelListProps {
  userId: string
  initialPage: ReelPage | null
}

export default function ReelList({ userId, initialPage }: ReelListProps) {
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
    <section aria-label="Reels" className="grid gap-5">
      <Button asChild variant="ghost" className="h-11 justify-self-end md:h-9">
        <Link href="/create/reel">Создать Reel</Link>
      </Button>
      {items.map((el) => (
        <ReelCard key={el.id} reel={el} isOwner={el.author.id === userId} onDelete={handleDelete} />
      ))}
      {items.length === 0 && !error && <p className="py-12 text-center">Пока нет Reels.</p>}
      {error && (
        <p role="alert" className="text-destructive">
          {errorMessages.SERVER_ERROR}
        </p>
      )}
      {(cursor || error) && (
        <Button variant="ghost" disabled={loading} onClick={handleLoadMore}>
          {loading && 'Загрузка…'}
          {!loading && (error ? 'Повторить' : 'Показать ещё')}
        </Button>
      )}
    </section>
  )
}
