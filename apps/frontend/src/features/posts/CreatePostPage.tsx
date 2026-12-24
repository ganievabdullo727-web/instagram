'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { createPost } from './posts.api'
import { uploadMedia } from '@/features/media/media.api'
import { errorMessages } from '@/lib/error-messages'
import DialogDiscardPost from './DialogDiscardPost'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { ChevronLeft, X, SquarePlus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Progress } from '@/components/ui/progress'
import { Textarea } from '@/components/ui/textarea'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import type { UploadedMedia } from '@instagram/shared'
import MediaPicker from '@/features/media/MediaPicker'
import { cn } from '@/lib/utils'

const schema = z.object({ caption: z.string().trim().max(2200, 'Не больше 2200 символов') })
type PostInput = z.infer<typeof schema>
type PostFile = UploadedMedia & { name: string }
type Step = 'select' | 'preview' | 'caption'

export default function CreatePostPage() {
  const router = useRouter()
  const [open, setOpen] = useState(true)
  const [confirm, setConfirm] = useState(false)
  const [step, setStep] = useState<Step>('select')
  const [items, setItems] = useState<PostFile[]>([])
  const [saving, setSaving] = useState(false)
  const [hasCaption, setHasCaption] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PostInput>({
    resolver: zodResolver(schema),
    defaultValues: { caption: '' },
  })

  const handleSelect = async (files: FileList) => {
    if (saving || isSubmitting) return
    if (files.length === 0) return
    if (items.length + files.length > 10) return setError('Можно выбрать до 10 файлов')
    for (const file of files) {
      const photo = file.type.slice(0, 6) === 'image/'
      const video = file.type.slice(0, 6) === 'video/'
      if (!photo && !video) return setError(file.name + ' — ' + errorMessages.FILE_TYPE)
      if (file.size > (photo ? 10000000 : 50000000))
        return setError(file.name + ' — ' + errorMessages.FILE_TOO_LARGE)
    }
    setError('')
    setSaving(true)
    const uploaded: PostFile[] = []
    for (const file of files) {
      const result = await uploadMedia(file, 'POST')
      if (typeof result === 'string') {
        setSaving(false)
        return setError(file.name + ' — ' + errorMessages[result])
      }
      uploaded.push({ mediaId: result.mediaId, name: file.name, kind: result.kind })
    }
    setItems([...items, ...uploaded])
    setSaving(false)
    setStep('preview')
  }

  const handleDiscard = () => {
    reset()
    setError('')
    setHasCaption(false)
    setItems([])
    setStep('select')
    setConfirm(false)
    setOpen(false)
    router.replace('/')
  }

  const handleClose = () => {
    if (saving || isSubmitting) return
    if (items.length > 0 || hasCaption) return setConfirm(true)
    handleDiscard()
  }

  const handleBack = () => {
    if (step === 'caption') return setStep('preview')
    handleClose()
  }

  const onSubmit = async (data: PostInput) => {
    if (items.length === 0 || saving || isSubmitting) return
    setError('')
    const mediaIds = items.map((el) => el.mediaId)
    const result = await createPost({ mediaIds, caption: data.caption })
    if (typeof result === 'string') return setError(errorMessages[result])

    reset()
    setOpen(false)
    router.replace('/p/' + result.id)
  }

  const showCaption = step === 'caption'
  return (
    <main className="grid min-h-dvh place-items-center">
      <Button className="h-11 md:h-9" onClick={() => setOpen(true)}>
        <SquarePlus />
        Создать публикацию
      </Button>
      {/* Создание публикации */}
      <Dialog open={open} onOpenChange={handleClose}>
        <DialogContent
          showCloseButton={false}
          className={cn(
            'max-h-[94dvh] max-w-[calc(100%-2.5rem)] gap-0 overflow-y-auto rounded-2xl p-0 sm:max-w-[470px]',
            showCaption && 'md:max-w-[790px]',
          )}
        >
          {/* Шапка */}
          <DialogHeader className="sticky top-0 z-10 flex h-12 flex-row items-center justify-center border-b bg-popover px-12">
            {step !== 'select' && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Назад"
                className="absolute left-1 size-11"
                disabled={saving || isSubmitting}
                onClick={handleBack}
              >
                <ChevronLeft className="size-6" />
              </Button>
            )}
            <DialogTitle className="text-center text-base font-semibold">
              Создание публикации
            </DialogTitle>
            <DialogDescription className="sr-only">
              Выберите фото или видео и добавьте описание
            </DialogDescription>
            {step === 'preview' && (
              <Button
                variant="ghost"
                className="absolute right-1 h-11 text-primary md:h-9"
                disabled={saving}
                onClick={() => setStep('caption')}
              >
                Далее
              </Button>
            )}
            {step !== 'preview' && (
              <Button
                variant="ghost"
                size="icon"
                aria-label="Закрыть"
                className="absolute right-1 size-11"
                onClick={handleClose}
              >
                <X className="size-5" />
              </Button>
            )}
          </DialogHeader>
          <div className="flex min-w-0 flex-col md:flex-row">
            {/* Выбор файлов и порядок */}
            <MediaPicker
              items={items}
              editing={!showCaption && !saving}
              onSelect={handleSelect}
              onChange={(next) => {
                setItems(next)
                setError('')
                if (next.length === 0) setStep('select')
              }}
            />
            {/* Описание */}
            {step === 'caption' && (
              <form
                onSubmit={handleSubmit(onSubmit)}
                className="flex flex-col gap-4 border-t p-5 md:w-80 md:border-t-0 md:border-l"
              >
                <Label htmlFor="caption">Описание</Label>
                <Textarea
                  id="caption"
                  readOnly={isSubmitting}
                  placeholder="Добавьте подпись..."
                  className="min-h-28 resize-none text-base md:text-sm"
                  aria-invalid={errors.caption !== undefined}
                  {...register('caption', {
                    onChange: (event) => setHasCaption(event.target.value.length > 0),
                  })}
                />
                {errors.caption && (
                  <p role="alert" className="text-sm text-destructive">
                    {errors.caption.message}
                  </p>
                )}
                <Button type="submit" disabled={saving || isSubmitting} className="h-11 md:h-9">
                  {isSubmitting ? 'Сохранение…' : 'Поделиться'}
                </Button>
              </form>
            )}
          </div>
          {saving && (
            <div className="flex flex-col gap-2 p-4">
              <Progress value={null} aria-label="Загрузка файлов" className="bg-primary/20" />
              <p role="status" className="text-sm">
                Загрузка…
              </p>
            </div>
          )}
          {error && (
            <p role="alert" className="p-4 text-sm text-destructive">
              {error}
            </p>
          )}
        </DialogContent>
      </Dialog>
      <DialogDiscardPost
        open={confirm}
        onClose={() => setConfirm(false)}
        onDiscard={handleDiscard}
      />
    </main>
  )
}
