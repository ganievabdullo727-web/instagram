'use client'

import { useState } from 'react'
import type { FeedPage } from '@instagram/shared'
import { Image as ImageIcon } from 'lucide-react'
import FeedMore from './FeedMore'
import PostCard from '@/features/posts/PostCard'
import { getFeedPage } from './feed.api'

interface FeedListProps {
  userId: string
  initialPage: FeedPage | null
}

export default function FeedList({ userId, initialPage }: FeedListProps) {
  const [page, setPage] = useState(initialPage)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(initialPage ? '' : 'Не удалось загрузить ленту.')

  const handleLoadMore = async () => {
    if (saving || page?.nextCursor === null) return
    setSaving(true)
    const result = await getFeedPage(page?.nextCursor ?? undefined)
    setSaving(false)
    if (!result) return setError('Не удалось загрузить ленту.')
    setError('')
    setPage((prev) => {
      if (!prev) return result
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
    <section aria-label="Лента" className="flex min-w-0 flex-col gap-5">
      {page?.items.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-14 text-center">
          <ImageIcon aria-hidden="true" className="size-12 rounded-xl bg-muted p-3" />
          <h2 className="font-semibold">Пока нет публикаций</h2>
        </div>
      )}
      {page?.items.map((el) => (
        <PostCard
          key={el.id}
          post={el}
          single={false}
          isOwner={el.author.id === userId}
          userId={userId}
        />
      ))}
      {error && (
        <p role="alert" className="px-3 text-center text-sm text-destructive">
          {error}
        </p>
      )}
      {(page?.nextCursor || !page) && (
        <FeedMore saving={saving} error={error} onLoadMore={handleLoadMore} />
      )}
    </section>
  )
}
