'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { ReelPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import ReelCard from './ReelCard'
import { getReelsPage } from './stories-reels.api'

interface ReelListProps {
  userId: string
  initialPage: ReelPage | null
}

export default function ReelList({ userId, initialPage }: ReelListProps) {
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(!initialPage)

  const handleLoadMore = async () => {
    if (loading) return
    setLoading(true)
    const page = await getReelsPage(cursor ?? undefined)
    setLoading(false)
    if (!page) return setError(true)
    setError(false)
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => !prev.find((item) => item.id === el.id)),
    ])
    setCursor(page.nextCursor)
  }

  const handleDelete = (id: string) => setItems((prev) => prev.filter((el) => el.id !== id))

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
          Не удалось загрузить Reels.
        </p>
      )}
      {(cursor || error) && (
        <Button variant="ghost" disabled={loading} onClick={handleLoadMore}>
          {error ? 'Повторить' : 'Показать ещё'}
        </Button>
      )}
    </section>
  )
}
