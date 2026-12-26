'use client'

import { useId, useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import {
  createHighlight,
  getHighlightStories,
  type Highlight,
  type HighlightStory,
} from './highlights.api'
import StoryPreview from './StoryPreview'

interface AddHighlightProps {
  onAdd: (highlight: Highlight) => void
}

export default function AddHighlight({ onAdd }: AddHighlightProps) {
  const { language, t } = useText()
  const nameInput = useId()
  const [open, setOpen] = useState(false)
  const [stories, setStories] = useState<HighlightStory[] | null>(null)
  const [choicesFailed, setChoicesFailed] = useState(false)
  const [title, setTitle] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

  const handleLoad = async () => {
    const items = await getHighlightStories()
    setStories(items)
    setChoicesFailed(!items)
  }

  const handleOpen = (next: boolean) => {
    if (saving) return
    if (next) {
      setTitle('')
      setStories(null)
      setChoicesFailed(false)
      setPicked([])
      setSaveFailed(false)
      void handleLoad()
    }
    setOpen(next)
  }

  const handleCreate = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!title.trim() || picked.length === 0 || saving) return
    setSaving(true)
    setSaveFailed(false)
    const highlight = await createHighlight(title.trim(), picked)
    setSaving(false)
    if (!highlight) return setSaveFailed(true)
    onAdd(highlight)
    setOpen(false)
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
                      <StoryPreview kind={story.mediaKind} src={getMediaUrl(story.mediaId)} />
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
