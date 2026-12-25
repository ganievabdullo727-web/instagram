'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Comment, ErrorCode } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { errorMessages } from '@/lib/error-messages'
import { createComment } from './feed.api'

const schema = z.object({
  text: z.string().trim().min(1, 'Введите текст').max(2200, 'Не больше 2200 символов'),
})
type CommentInput = z.infer<typeof schema>

interface CommentFormProps {
  postId: string
  parentId?: string
  missing?: boolean
  onCreated: (comment: Comment) => void
  onAccessError: (code: ErrorCode) => void
}

export default function CommentForm({
  postId,
  parentId,
  missing,
  onCreated,
  onAccessError,
}: CommentFormProps) {
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CommentInput>({
    resolver: zodResolver(schema),
    defaultValues: { text: '' },
  })
  const fieldId = 'comment-' + (parentId ?? postId)
  const label = parentId ? 'Ваш ответ' : 'Добавьте комментарий'

  const onSubmit = async (data: CommentInput) => {
    if (isSubmitting || missing) return
    setError('')
    const result = await createComment(postId, { text: data.text, parentId })
    if (typeof result === 'string') {
      onAccessError(result)
      return setError(errorMessages[result])
    }
    reset()
    onCreated(result)
  }

  return (
    <form className="grid min-w-0 gap-1 border-t py-2" onSubmit={handleSubmit(onSubmit)}>
      <Label htmlFor={fieldId} className="sr-only">
        {label}
      </Label>
      <Textarea
        id={fieldId}
        placeholder={label + '…'}
        readOnly={isSubmitting}
        aria-invalid={!!errors.text}
        className="min-h-11 resize-none border-0 p-2 text-base shadow-none md:text-sm"
        {...register('text')}
      />
      {errors.text && (
        <p role="alert" className="text-destructive">
          {errors.text.message}
        </p>
      )}
      {error && (
        <p role="alert" className="text-destructive">
          {error}
        </p>
      )}
      <Button
        type="submit"
        variant="ghost"
        disabled={isSubmitting || missing}
        className="h-11 justify-self-end text-primary md:h-9"
      >
        {isSubmitting ? 'Отправка…' : 'Опубликовать'}
      </Button>
    </form>
  )
}
