'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Post } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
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
import { getMediaUrl } from '@/features/media/media.api'
import { errorMessages } from '@/lib/error-messages'
import { updatePost } from './posts.api'

const schema = z.object({
  caption: z.string().trim().max(2200, 'Не больше 2200 символов'),
})

type CaptionInput = z.infer<typeof schema>

interface DialogEditCaptionProps {
  post: Post
  onClose: () => void
}

export default function DialogEditCaption({ post, onClose }: DialogEditCaptionProps) {
  const router = useRouter()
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
    const code = await updatePost(post.id, { caption: data.caption })
    if (code) return setError(errorMessages[code])

    onClose()
    router.refresh()
  }

  return (
    <Dialog open onOpenChange={handleClose}>
      <DialogContent
        showCloseButton={false}
        className="max-h-[94dvh] gap-0 overflow-y-auto rounded-xl p-0 sm:max-w-[calc(100%-2rem)] lg:max-w-[922px]"
      >
        <form onSubmit={handleSubmit(onSubmit)}>
          {/* Шапка */}
          <DialogHeader className="sticky top-0 z-10 border-b bg-popover">
            <div className="grid min-h-11 grid-cols-[auto_1fr_auto] items-center px-1 md:px-3">
              <Button
                type="button"
                variant="ghost"
                className="h-11 px-2"
                disabled={isSubmitting}
                onClick={handleClose}
              >
                Отмена
              </Button>
              <DialogTitle className="text-center text-sm font-semibold md:text-base">
                Редактирование информации
              </DialogTitle>
              <Button
                type="submit"
                variant="ghost"
                className="h-11 px-2 font-semibold text-primary"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Сохранение…' : 'Готово'}
              </Button>
            </div>
            <DialogDescription className="sr-only">Изменить описание публикации</DialogDescription>
          </DialogHeader>
          <div className="flex min-w-0 flex-col md:flex-row">
            {/* Исходные файлы */}
            <div className="flex min-w-0 snap-x snap-mandatory overflow-x-auto bg-muted md:flex-1">
              {post.media.map((el) => (
                <div
                  key={el.mediaId}
                  className="aspect-square max-h-[38dvh] w-full shrink-0 snap-center md:max-h-[76dvh]"
                >
                  <MediaView
                    mediaId={el.mediaId}
                    kind={el.kind}
                    alt={post.caption || 'Публикация ' + post.author.username}
                  />
                </div>
              ))}
            </div>
            {/* Автор и описание */}
            <div className="flex min-w-0 flex-col gap-3 border-t p-4 md:w-[340px] md:border-t-0 md:border-l">
              <div className="flex items-center gap-3">
                <Avatar className="size-8">
                  {post.author.avatarId && (
                    <AvatarImage src={getMediaUrl(post.author.avatarId)} alt="" />
                  )}
                  <AvatarFallback>{post.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="min-w-0 truncate text-sm font-semibold">
                  {post.author.username}
                </span>
              </div>
              <Label htmlFor="caption" className="sr-only">
                Описание
              </Label>
              <Textarea
                id="caption"
                placeholder="Добавьте подпись..."
                aria-invalid={errors.caption !== undefined}
                className="max-h-48 min-h-28 resize-none border-0 px-1 text-base shadow-none md:min-h-44 md:text-sm"
                readOnly={isSubmitting}
                {...register('caption')}
              />
              {errors.caption && (
                <p role="alert" className="text-sm text-destructive">
                  {errors.caption.message}
                </p>
              )}
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
            </div>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
