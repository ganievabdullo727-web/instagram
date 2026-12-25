'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import type { StoryPage } from '@instagram/shared'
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

export default function StoryArchive({ initialPage }: { initialPage: StoryPage | null }) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [selected, setSelected] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(!initialPage)
  const story = items.find((el) => el.id === selected)

  const handleReady = (element: HTMLDivElement | null) => {
    if (element && !ready) setReady(true)
  }

  const handleLoadMore = async () => {
    if (loading) return
    setLoading(true)
    const page = await getStoryArchivePage(cursor ?? undefined)
    setLoading(false)
    if (!page) return setError(true)
    setError(false)
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => !prev.find((item) => item.id === el.id)),
    ])
    setCursor(page.nextCursor)
  }

  const handleDelete = () => {
    setItems((prev) => prev.filter((el) => el.id !== selected))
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
          Публикации
        </TabsTrigger>
        <TabsTrigger value="stories" className="md:max-w-40">
          Истории
        </TabsTrigger>
      </TabsList>
      <TabsContent value="stories" className="grid gap-3">
        <div ref={handleReady} className="grid grid-cols-3 gap-1 md:gap-4">
          {items.map((el) => (
            <Button
              key={el.id}
              variant="ghost"
              aria-label="Открыть историю"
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
          <p className="py-12 text-center">В архиве пока нет историй.</p>
        )}
        {error && (
          <p role="alert" className="text-destructive">
            Не удалось загрузить архив.
          </p>
        )}
        {(cursor || error) && (
          <Button variant="ghost" disabled={loading} onClick={handleLoadMore}>
            {error ? 'Повторить' : 'Показать ещё'}
          </Button>
        )}
        {story && (
          <Dialog open onOpenChange={(open) => !open && setSelected('')}>
            <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-[430px] [&_video]:max-h-[65dvh]">
              <DialogHeader>
                <DialogTitle>История</DialogTitle>
                <DialogDescription>
                  {new Date(story.createdAt).toLocaleDateString(
                    document.documentElement.lang || undefined,
                  )}
                </DialogDescription>
              </DialogHeader>
              <MediaView mediaId={story.mediaId} kind={story.mediaKind} alt="История" />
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
