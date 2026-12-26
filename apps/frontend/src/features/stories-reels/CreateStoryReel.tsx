'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Images, X } from 'lucide-react'
import type { UploadedMedia } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Textarea } from '@/components/ui/textarea'
import MediaPicker from '@/features/media/MediaPicker'
import DialogDiscardPost from '@/features/posts/DialogDiscardPost'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { createReel, createStory } from './stories-reels.api'

const schema = z.object({ caption: z.string().trim().max(2200, 'Не больше 2200 символов') })
type FormInput = z.infer<typeof schema>

interface CreateStoryReelProps {
  purpose: 'STORY' | 'REEL'
}

export default function CreateStoryReel({ purpose }: CreateStoryReelProps) {
  const router = useRouter()
  const { t } = useText()
  const [file, setFile] = useState<UploadedMedia>()
  // Story-ро танҳо дӯстони наздик мебинанд.
  const [closeOnly, setCloseOnly] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormInput>({
    resolver: zodResolver(schema),
    defaultValues: { caption: '' },
  })
  const isStory = purpose === 'STORY'

  const handleClose = () => {
    if (isSubmitting) return
    if (file) return setConfirm(true)
    router.replace('/')
  }

  const onSubmit = async (data: FormInput) => {
    if (!file || isSubmitting) return
    setError('')
    if (isStory) {
      const story = await createStory({ mediaId: file.mediaId, closeOnly })
      if (typeof story === 'string') return setError(errorMessages[story])
      router.replace('/stories/' + story.author.username)
    } else {
      const reel = await createReel({ mediaId: file.mediaId, caption: data.caption })
      if (typeof reel === 'string') return setError(errorMessages[reel])
      router.replace('/reels/' + reel.id)
    }
    router.refresh()
  }

  return (
    <main>
      <Dialog open onOpenChange={handleClose}>
        <DialogContent
          showCloseButton={false}
          className="max-h-[94dvh] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-[470px]"
        >
          <DialogHeader className="flex h-12 flex-row items-center justify-center border-b">
            <DialogTitle asChild className="text-base">
              <h1 aria-label={t(isStory ? 'Создать историю' : 'Создать Reel')}>
                {t(isStory ? 'Создание истории' : 'Создание Reel')}
              </h1>
            </DialogTitle>
            <DialogDescription className="sr-only">
              {t(isStory ? 'Фото или видео до 60 секунд' : 'Видео до 90 секунд')}
            </DialogDescription>
            <Button
              variant="ghost"
              size="icon"
              className="absolute right-1 size-11"
              aria-label={t('Закрыть')}
              onClick={handleClose}
              disabled={isSubmitting}
            >
              <X />
            </Button>
          </DialogHeader>
          <form
            className="grid min-h-72 content-center gap-4 p-5"
            onSubmit={handleSubmit(onSubmit)}
          >
            {!file && <Images aria-hidden="true" className="mx-auto size-16" strokeWidth={1.2} />}
            <div className="[&_label]:bg-primary [&_label]:font-semibold [&_label]:text-primary-foreground [&_fieldset]:justify-items-center [&_fieldset]:border-0 [&_video]:max-h-[45dvh]">
              <MediaPicker
                purpose={purpose}
                disabled={isSubmitting}
                onChange={(items) => {
                  setFile(items[0])
                  setError('')
                }}
              />
            </div>
            {file && !isStory && (
              <>
                <Label htmlFor="caption">{t('Подпись')}</Label>
                <Textarea id="caption" readOnly={isSubmitting} {...register('caption')} />
                {errors.caption && (
                  <p role="alert" className="text-destructive">
                    {t(errors.caption.message ?? '')}
                  </p>
                )}
              </>
            )}
            {file && isStory && (
              <Label
                htmlFor="close-only"
                className="flex min-h-11 items-center justify-between font-normal"
              >
                {t('Только для близких друзей')}
                <Switch
                  id="close-only"
                  checked={closeOnly}
                  disabled={isSubmitting}
                  onCheckedChange={setCloseOnly}
                />
              </Label>
            )}
            {error && (
              <p role="alert" className="text-destructive">
                {t(error)}
              </p>
            )}
            {file && (
              <Button type="submit" disabled={isSubmitting} className="h-11 font-semibold md:h-9">
                {t(isSubmitting ? 'Публикация…' : 'Поделиться')}
              </Button>
            )}
          </form>
        </DialogContent>
      </Dialog>
      <DialogDiscardPost
        open={confirm}
        onClose={() => setConfirm(false)}
        onDiscard={() => router.replace('/')}
      />
    </main>
  )
}
