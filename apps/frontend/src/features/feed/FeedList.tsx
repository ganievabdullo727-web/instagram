'use client'

import { useState } from 'react'
import type { FeedPage } from '@instagram/shared'
import { Image as ImageIcon } from 'lucide-react'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import FeedMore from './FeedMore'
import PostCard from '@/features/posts/PostCard'
import { getFeedPage } from './feed.api'

interface FeedListProps {
  userId: string
  initialPage: FeedPage | null
}

export default function FeedList({ userId, initialPage }: FeedListProps) {
  const { t } = useText()
  const initial = {
    source: initialPage,
    page: initialPage,
    error: initialPage ? '' : errorMessages.SERVER_ERROR,
  }
  const [loaded, setLoaded] = useState(initial)
  const [saving, setSaving] = useState(false)
  // После обновления с сервера не показываем страницы прежней ленты.
  if (loaded.source !== initialPage) setLoaded(initial)
  const { page, error } = loaded

  const handleLoadMore = async () => {
    if (saving || page?.nextCursor === null) return
    setSaving(true)
    const result = await getFeedPage(page?.nextCursor ?? undefined)
    setSaving(false)
    if (!result) return setLoaded({ source: initialPage, page, error: errorMessages.SERVER_ERROR })
    const items = page?.items ?? []
    const added = result.items.filter((el) => !items.find((item) => item.id === el.id))
    setLoaded({
      source: initialPage,
      page: { items: [...items, ...added], nextCursor: result.nextCursor },
      error: '',
    })
  }

  return (
    <section aria-label={t('Лента')} className="flex min-w-0 flex-col gap-5">
      {page?.items.length === 0 && (
        <div className="flex flex-col items-center gap-3 rounded-2xl border px-4 py-14 text-center">
          <ImageIcon aria-hidden="true" className="size-12 rounded-xl bg-muted p-3" />
          <h2 className="font-semibold">{t('Пока нет публикаций')}</h2>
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
          {t(error)}
        </p>
      )}
      {(page?.nextCursor || !page) && (
        <FeedMore saving={saving} error={error} onLoadMore={handleLoadMore} />
      )}
    </section>
  )
}
