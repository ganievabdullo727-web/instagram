'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Bookmark, Copy, Play } from 'lucide-react'
import type { GridPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import MediaView from '@/features/media/MediaView'
import { cn } from '@/lib/utils'
import { getTagPage } from '@/features/tags/tags.api'
import { getExplorePage, getSavedPage } from './explore.api'

interface ExploreGridProps {
  initialPage: GridPage | null
  saved: boolean
  // Саҳифаи хештег.
  tag?: string
}

export default function ExploreGrid({ initialPage, saved, tag }: ExploreGridProps) {
  const { t } = useText()
  const [ready, setReady] = useState(false)
  const initial = { source: initialPage, page: initialPage, error: !initialPage }
  const [loaded, setLoaded] = useState(initial)
  const [saving, setSaving] = useState(false)
  if (loaded.source !== initialPage) setLoaded(initial)
  const { page, error } = loaded

  const handleReady = (element: HTMLElement | null) => {
    if (element && !ready) setReady(true)
  }

  const handleLoadMore = async () => {
    if (saving || page?.nextCursor === null) return
    setSaving(true)
    const cursor = page?.nextCursor ?? undefined
    let result: GridPage | null
    if (tag) result = await getTagPage(tag, cursor)
    else result = saved ? await getSavedPage(cursor) : await getExplorePage(cursor)
    setSaving(false)
    if (!result) return setLoaded({ source: initialPage, page, error: true })
    const items = page?.items ?? []
    const added = result.items.filter(
      (el) => items.find((item) => item.type === el.type && item.id === el.id) === undefined,
    )
    setLoaded({
      source: initialPage,
      page: { items: [...items, ...added], nextCursor: result.nextCursor },
      error: false,
    })
  }

  return (
    <section
      ref={handleReady}
      aria-label={t(saved ? 'Все публикации' : 'Интересное')}
      className="flex flex-col gap-3"
    >
      {page?.items.length === 0 && (
        <div className="mx-auto flex max-w-sm flex-col items-center gap-4 px-5 py-16 text-center">
          {saved && (
            <Bookmark
              className="size-16 rounded-full border border-current p-3"
              strokeWidth={1.25}
            />
          )}
          <h2 className="text-xl font-semibold">
            {t(saved ? 'Сохранить' : 'Пока нет публикаций')}
          </h2>
          {saved && (
            <p className="text-sm">
              {t('Сохраняйте фото и видео, которые хотите посмотреть снова.')}
            </p>
          )}
        </div>
      )}
      <div className="grid grid-cols-3 gap-px md:gap-1">
        {page?.items.map((el, index) => (
          <Link
            key={el.type + el.id}
            href={el.type === 'POST' ? '/p/' + el.id : '/reels/' + el.id}
            aria-label={t(el.type === 'POST' ? 'Публикация' : 'Reel') + ' ' + (index + 1)}
            className={cn(
              'relative overflow-hidden bg-muted hover:opacity-90 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring',
              saved ? 'aspect-[3/4]' : 'aspect-square md:aspect-[3/4]',
            )}
          >
            <div
              className="pointer-events-none size-full [&_div]:h-full [&_img]:h-full [&_img]:max-h-none [&_img]:rounded-none [&_img]:object-cover [&_video]:h-full [&_video]:rounded-none [&_video]:object-cover"
              onLoadedMetadata={(event) => {
                if (event.target instanceof HTMLVideoElement) {
                  event.target.controls = false
                  event.target.muted = true
                }
              }}
            >
              {ready && <MediaView mediaId={el.mediaId} kind={el.mediaKind} alt="" />}
            </div>
            {el.mediaCount > 1 && (
              <Copy aria-hidden className="absolute top-2 right-2 size-5 text-primary-foreground" />
            )}
            {el.mediaCount === 1 && el.mediaKind === 'VIDEO' && (
              <Play
                aria-hidden
                className="absolute top-2 right-2 size-5 fill-current text-primary-foreground"
              />
            )}
          </Link>
        ))}
      </div>
      {error && (
        <p role="alert" className="text-center text-destructive">
          {t(errorMessages.SERVER_ERROR)}
        </p>
      )}
      {(page?.nextCursor || error) && (
        <Button
          type="button"
          variant="ghost"
          className="h-11"
          disabled={saving}
          onClick={handleLoadMore}
        >
          {saving && t('Загрузка…')}
          {!saving && t(error ? 'Повторить' : 'Показать ещё')}
        </Button>
      )}
    </section>
  )
}
