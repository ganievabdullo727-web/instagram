'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { ErrorCode, Post, UpdatePostInput } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog'
import MediaView from '@/features/media/MediaView'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'

const schema = z.object({
  caption: z.string().trim().max(2200, 'Не больше 2200 символов'),
})

type CaptionInput = z.infer<typeof schema>

interface DialogEditCaptionProps {
  post: Post
  onClose: () => void
  onSave: (input: UpdatePostInput) => Promise<ErrorCode | undefined>
}

export default function DialogEditCaption({ post, onClose, onSave }: DialogEditCaptionProps) {
  const { t } = useText()
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CaptionInput>({
    resolver: zodResolver(schema),
    defaultValues: { caption: post.caption },
  })

  const handleClose = () => {
    if (isSubmitting) return
    onClose()
  }

  const onSubmit = async (data: CaptionInput) => {
    setError('')
    const code = await onSave({ caption: data.caption })
    if (code) return setError(errorMessages[code])

    onClose()
  }

  return (
    <Dialog open onOpenChange={handleClose}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[94dvh] gap-0 overflow-y-auto rounded-xl p-0 sm:max-w-[calc(100%-2rem)] lg:max-w-[922px]"
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Сарлавҳа */}
          <DialogHeader className="sticky top-0 z-10 border-b bg-popover">
            <div className="grid min-h-11 grid-cols-[auto_1fr_auto] items-center px-1 md:px-3">
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-2"
                disabled={isSubmitting}
                onClick={handleClose}
              >
                {t('Отмена')}
              </Button>
              <DialogTitle className="text-center text-sm font-semibold md:text-base">
                {t('Редактирование информации')}
              </DialogTitle>
              <Button
                type="submit"
                variant="ghost"
                className="h-11 px-2 font-semibold text-primary"
                disabled={isSubmitting}
              >
                {t(isSubmitting ? 'Сохранение…' : 'Готово')}
              </Button>
            </div>
            <DialogDescription className="sr-only">
              {t('Изменить описание публикации')}
            </DialogDescription>
          </DialogHeader>
          <div className="flex min-w-0 flex-col md:flex-row">
            {/* Файлҳои пост */}
            <div className="flex min-w-0 snap-x snap-mandatory overflow-x-auto bg-muted md:flex-1">
              {post.media.map((el) => (
                <div
                  key={el.mediaId}
                  className="aspect-square max-h-[38dvh] w-full shrink-0 snap-center md:max-h-[76dvh]"
                >
                  <MediaView
                    mediaId={el.mediaId}
                    kind={el.kind}
                    alt={post.caption || t('Публикация {name}', { name: post.author.username })}
                  />
                </div>
              ))}
            </div>
            {/* Муаллиф ва подпись */}
            <div className="flex min-w-0 flex-col gap-3 border-t p-4 md:w-[340px] md:border-t-0 md:border-l">
              <div className="flex items-center gap-3">
                <UserAvatar user={post.author} className="size-8" />
                <span className="min-w-0 truncate text-sm font-semibold">
                  {post.author.username}
                </span>
              </div>
              <Label htmlFor="caption" className="sr-only">
                {t('Описание')}
              </Label>
              <Textarea
                id="caption"
                placeholder={t('Добавьте подпись...')}
                aria-invalid={errors.caption !== undefined}
                className="max-h-48 min-h-28 resize-none border-0 px-1 text-base shadow-none md:min-h-44 md:text-sm"
                readOnly={isSubmitting}
                {...register('caption')}
              />
              {errors.caption && (
                <p role="alert" className="text-sm text-destructive">
                  {t(errors.caption.message ?? '')}
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {t(error)}
                </p>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
