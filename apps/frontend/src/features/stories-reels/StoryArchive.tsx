'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { StoryPage } from '@instagram/shared'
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { getMediaUrl } from '@/features/media/media.api'
import MediaView from '@/features/media/MediaView'
import DeleteDialog from './DeleteDialog'
import StoryViewers from './StoryViewers'
import { getStoryArchivePage } from './stories-reels.api'

interface StoryArchiveProps {
  initialPage: StoryPage | null
}

export default function StoryArchive({ initialPage }: StoryArchiveProps) {
  const { t } = useText()
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const initial = {
    source: initialPage,
    items: initialPage?.items ?? [],
    cursor: initialPage?.nextCursor,
    error: !initialPage,
  }
  const [loaded, setLoaded] = useState(initial)
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(false)
  if (loaded.source !== initialPage) setLoaded(initial)
  const { items, cursor, error } = loaded
  const story = items.find((el) => el.id === selected)

  const handleReady = (element: HTMLDivElement | null) => {
    if (element && !ready) setReady(true)
  }

  const handleLoadMore = async () => {
    if (loading) return
    setLoading(true)
    const page = await getStoryArchivePage(cursor ?? undefined)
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

  const handleDelete = () => {
    setLoaded((prev) => {
      const current = prev.source === initialPage ? prev : initial
      return { ...current, items: current.items.filter((el) => el.id !== selected) }
    })
    setSelected('')
    router.refresh()
  }

  return (
    <Tabs
      value="stories"
      onValueChange={(value) => {
        if (value === 'posts') router.push('/archive')
      }}
    >
      <TabsList variant="line" className="h-11 w-full border-b">
        <TabsTrigger value="posts" className="md:max-w-40">
          {t('Публикации')}
        </TabsTrigger>
        <TabsTrigger value="stories" className="md:max-w-40">
          {t('Истории')}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="stories" className="grid gap-3">
        <div ref={handleReady} className="grid grid-cols-3 gap-1 md:gap-4">
          {items.map((el) => (
            <Button
              key={el.id}
              variant="ghost"
              aria-label={t('Открыть историю')}
              className="relative aspect-[9/16] h-auto w-full overflow-hidden rounded-none bg-black p-0 hover:bg-black"
              onClick={() => setSelected(el.id)}
            >
              {el.mediaKind === 'VIDEO' ? (
                <video
                  src={getMediaUrl(el.mediaId)}
                  muted
                  playsInline
                  preload="metadata"
                  className="size-full object-cover"
                />
              ) : (
                <picture className="size-full">
                  <img
                    src={getMediaUrl(el.mediaId)}
                    alt=""
                    loading="lazy"
                    className="size-full object-cover"
                  />
                </picture>
              )}
              <time
                dateTime={el.createdAt}
                className="absolute top-2 left-2 rounded-md bg-background p-1 text-xs text-foreground"
              >
                {ready &&
                  new Date(el.createdAt).toLocaleDateString(
                    document.documentElement.lang || undefined,
                  )}
              </time>
            </Button>
          ))}
        </div>
        {!error && items.length === 0 && (
          <p className="py-12 text-center">{t('В архиве пока нет историй.')}</p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            {t(errorMessages.SERVER_ERROR)}
          </p>
        )}
        {(cursor || error) && (
          <Button variant="ghost" disabled={loading} onClick={handleLoadMore}>
            {loading && t('Загрузка…')}
            {!loading && t(error ? 'Повторить' : 'Показать ещё')}
          </Button>
        )}
        {story && (
          <Dialog open onOpenChange={(open) => !open && setSelected('')}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[430px] [&_video]:max-h-[65dvh]">
              <DialogHeader>
                <DialogTitle>{t('История')}</DialogTitle>
                <DialogDescription>
                  {new Date(story.createdAt).toLocaleDateString(
                    document.documentElement.lang || undefined,
                  )}
                </DialogDescription>
              </DialogHeader>
              <MediaView mediaId={story.mediaId} kind={story.mediaKind} alt={t('История')} />
              <div className="flex justify-between">
                <StoryViewers storyId={story.id} />
                <DeleteDialog id={story.id} type="STORY" onDeleted={handleDelete} />
              </div>
            </DialogContent>
          </Dialog>
        )}
      </TabsContent>
    </Tabs>
  )
}
