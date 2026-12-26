'use client'

import { useEffect, useId, useState, type FormEvent } from 'react'
import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { getMediaUrl } from '@/features/media/media.api'
import { MediaContent } from '@/features/media/MediaView'
import { useText } from '@/features/preferences/PreferencesProvider'
import { api } from '@/lib/api'
import { cn } from '@/lib/utils'

interface HighlightStory {
  id: string
  mediaId: string
  mediaKind: 'IMAGE' | 'VIDEO'
  createdAt: string
}

interface Highlight {
  id: string
  title: string
  stories: HighlightStory[]
}

function StoryPreview({ story, src }: { story: HighlightStory; src: string }) {
  if (story.mediaKind === 'VIDEO') {
    return (
      <video
        aria-hidden="true"
        src={src}
        muted
        playsInline
        preload="metadata"
        className="size-full object-cover"
      />
    )
  }
  return (
    <picture className="block size-full">
      <img src={src} alt="" loading="lazy" className="size-full object-cover" />
    </picture>
  )
}

function HighlightItem({
  highlight,
  isOwner,
  onDelete,
}: {
  highlight: Highlight
  isOwner: boolean
  onDelete: (id: string) => void
}) {
  const { t } = useText()
  const [position, setPosition] = useState(0)
  const [removing, setRemoving] = useState(false)
  const [removeFailed, setRemoveFailed] = useState(false)
  const cover = highlight.stories[0]
  const story = highlight.stories[position]
  if (!cover || !story) return null

  const handleDelete = async () => {
    if (removing) return
    setRemoving(true)
    setRemoveFailed(false)
    try {
      await api.delete('/preview/highlights/' + encodeURIComponent(highlight.id))
      onDelete(highlight.id)
    } catch {
      setRemoveFailed(true)
    } finally {
      setRemoving(false)
    }
  }

  return (
    <Dialog onOpenChange={(open) => open && setPosition(0)}>
      <DialogTrigger asChild>
        <Button
          variant="ghost"
          className="grid h-auto w-[5.5rem] shrink-0 justify-items-center gap-2 px-1 py-1.5"
        >
          <span className="size-16 overflow-hidden rounded-full border-2 border-border bg-muted p-0.5">
            <span className="block size-full overflow-hidden rounded-full">
              <StoryPreview
                story={cover}
                src={'/api/preview/highlights/media/' + encodeURIComponent(cover.mediaId)}
              />
            </span>
          </span>
          <span className="block w-full truncate text-xs">{highlight.title}</span>
        </Button>
      </DialogTrigger>
      <DialogContent
        className="max-h-[90dvh] overflow-y-auto sm:max-w-md [&_video]:max-h-[57dvh] [&_video]:object-contain"
        onKeyDown={(event) => {
          if (event.target instanceof HTMLVideoElement || event.defaultPrevented) return
          if (event.key === 'ArrowLeft') setPosition((prev) => Math.max(0, prev - 1))
          if (event.key === 'ArrowRight')
            setPosition((prev) => Math.min(highlight.stories.length - 1, prev + 1))
        }}
      >
        <DialogHeader className="pr-9">
          <DialogTitle className="wrap-anywhere">{highlight.title}</DialogTitle>
          <DialogDescription aria-live="polite">
            {t('История {current} из {total}', {
              current: position + 1,
              total: highlight.stories.length,
            })}
          </DialogDescription>
        </DialogHeader>
        <MediaContent
          key={story.id}
          src={'/api/preview/highlights/media/' + encodeURIComponent(story.mediaId)}
          kind={story.mediaKind}
          alt={t('История {current} из {total}', {
            current: position + 1,
            total: highlight.stories.length,
          })}
        />
        <div className="flex items-center justify-between gap-2">
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="size-11 md:size-9"
            disabled={position === 0}
            aria-label={t('Предыдущая история')}
            onClick={() => setPosition(position - 1)}
          >
            <ChevronLeft aria-hidden />
          </Button>
          {isOwner && (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-lg"
                  className="size-11 md:size-9"
                  aria-label={t('Удалить')}
                >
                  <Trash2 aria-hidden />
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>{t('Удалить подборку?')}</AlertDialogTitle>
                  <AlertDialogDescription>
                    {t('Истории останутся в архиве.')}
                  </AlertDialogDescription>
                </AlertDialogHeader>
                {removeFailed && <p role="alert">{t('Не удалось удалить подборку.')}</p>}
                <AlertDialogFooter>
                  <AlertDialogCancel disabled={removing}>{t('Отмена')}</AlertDialogCancel>
                  <AlertDialogAction
                    variant="destructive"
                    disabled={removing}
                    onClick={(event) => {
                      event.preventDefault()
                      void handleDelete()
                    }}
                  >
                    {t('Удалить')}
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          )}
          <Button
            type="button"
            variant="outline"
            size="icon-lg"
            className="size-11 md:size-9"
            disabled={position === highlight.stories.length - 1}
            aria-label={t('Следующая история')}
            onClick={() => setPosition(position + 1)}
          >
            <ChevronRight aria-hidden />
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function AddHighlight({ onAdd }: { onAdd: (highlight: Highlight) => void }) {
  const { language, t } = useText()
  const nameInput = useId()
  const [open, setOpen] = useState(false)
  const [stories, setStories] = useState<HighlightStory[] | null>(null)
  const [choicesFailed, setChoicesFailed] = useState(false)
  const [title, setTitle] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  useEffect(() => {
    if (!open) return
    const controller = new AbortController()
    void api
      .get<{ items: HighlightStory[] }>('/preview/highlight-stories', {
        signal: controller.signal,
      })
      .then(({ data }) => setStories(data.items))
      .catch(() => {
        if (!controller.signal.aborted) setChoicesFailed(true)
      })
    return () => controller.abort()
  }, [open])

  const handleOpen = (next: boolean) => {
    if (saving) return
    if (next) {
      setTitle('')
      setStories(null)
      setChoicesFailed(false)
      setPicked([])
      setSaveFailed(false)
    }
    setOpen(next)
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || picked.length === 0 || saving) return
    setSaving(true)
    setSaveFailed(false)
    try {
      const { data } = await api.post<Highlight>('/preview/highlights', {
        title: title.trim(),
        storyIds: picked,
      })
      onAdd(data)
      setOpen(false)
    } catch {
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={t('Добавить в актуальное')}
          className="grid h-auto w-[5.5rem] shrink-0 justify-items-center gap-2 px-1 py-1.5"
        >
          <span className="grid size-16 place-items-center rounded-full border-2 border-dashed border-border bg-muted/40">
            <Plus aria-hidden className="size-6" />
          </span>
          <span className="text-xs">{t('Добавить')}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{t('Новая подборка')}</DialogTitle>
          <DialogDescription>{t('Выберите истории для подборки.')}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleCreate} className="grid gap-4">
          <label htmlFor={nameInput} className="grid gap-1.5 font-medium">
            {t('Название подборки')}
            <Input
              id={nameInput}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              maxLength={40}
              required
            />
          </label>
          {choicesFailed && <p role="alert">{t('Не удалось загрузить истории.')}</p>}
          {!choicesFailed && stories === null && <p role="status">{t('Загрузка…')}</p>}
          {stories?.length === 0 && <p>{t('Пока нет историй для подборки.')}</p>}
          {stories && stories.length > 0 && (
            <div className="grid max-h-[42dvh] grid-cols-3 gap-1 overflow-y-auto px-1">
              {stories.map((story, index) => {
                const checked = picked.includes(story.id)
                const date = new Date(story.createdAt).toLocaleDateString(language)
                return (
                  <Button
                    key={story.id}
                    type="button"
                    variant={checked ? 'secondary' : 'ghost'}
                    aria-pressed={checked}
                    aria-label={
                      t('История {current} из {total}', {
                        current: index + 1,
                        total: stories.length,
                      }) +
                      ', ' +
                      date
                    }
                    disabled={saving || (!checked && picked.length >= 10)}
                    className={cn(
                      'grid h-auto min-w-0 gap-1 p-1',
                      checked && 'ring-2 ring-primary',
                    )}
                    onClick={() =>
                      setPicked((prev) =>
                        prev.includes(story.id)
                          ? prev.filter((id) => id !== story.id)
                          : [...prev, story.id],
                      )
                    }
                  >
                    <span className="block aspect-[3/4] w-full overflow-hidden rounded-md bg-muted">
                      <StoryPreview story={story} src={getMediaUrl(story.mediaId)} />
                    </span>
                    <span className="truncate text-xs">{date}</span>
                  </Button>
                )
              })}
            </div>
          )}
          {saveFailed && <p role="alert">{t('Не удалось создать подборку.')}</p>}
          <DialogFooter>
            <Button type="submit" disabled={saving || !title.trim() || picked.length === 0}>
              {t('Создать')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export default function ProfileHighlights({
  username,
  isOwner,
}: {
  username: string
  isOwner: boolean
}) {
  const { t } = useText()
  const heading = useId()
  const [highlights, setHighlights] = useState<Highlight[] | null>(null)
  const [loadFailed, setLoadFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    void api
      .get<{ items: Highlight[] }>('/preview/highlights/' + encodeURIComponent(username), {
        signal: controller.signal,
      })
      .then(({ data }) => setHighlights(data.items))
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true)
      })
    return () => controller.abort()
  }, [username])

  if (!isOwner && !loadFailed && !highlights?.length) return null
  return (
    <section aria-labelledby={heading} className="grid gap-1 px-3 pb-4 md:px-5">
      <h2 id={heading} className="text-sm font-semibold">
        {t('Актуальное')}
      </h2>
      {loadFailed && <p role="alert">{t('Не удалось загрузить актуальное.')}</p>}
      <div className="flex gap-2 overflow-x-auto p-1">
        {highlights?.map((highlight) => (
          <HighlightItem
            key={highlight.id}
            highlight={highlight}
            isOwner={isOwner}
            onDelete={(id) => setHighlights((prev) => prev?.filter((item) => item.id !== id) ?? [])}
          />
        ))}
        {isOwner && (highlights !== null || loadFailed) && (
          <AddHighlight
            onAdd={(highlight) => {
              setLoadFailed(false)
              setHighlights((prev) => [highlight, ...(prev ?? [])])
            }}
          />
        )}
        {isOwner && highlights === null && !loadFailed && <p role="status">{t('Загрузка…')}</p>}
      </div>
    </section>
  )
}
