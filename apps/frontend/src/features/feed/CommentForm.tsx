'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { Comment, ErrorCode } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { createComment, type CommentType } from './comments.api'

const schema = z.object({
  text: z.string().trim().min(1, 'Введите текст').max(2200, 'Не больше 2200 символов'),
})
type CommentInput = z.infer<typeof schema>

interface CommentFormProps {
  type: CommentType
  id: string
  parentId?: string
  missing?: boolean
  onCreated: (comment: Comment) => void
  onAccessError: (code: ErrorCode) => void
}

export default function CommentForm({
  type,
  id,
  parentId,
  missing,
  onCreated,
  onAccessError,
}: CommentFormProps) {
  const { t } = useText()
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
  const fieldId = 'comment-' + (parentId ?? id)
  const label = t(parentId ? 'Ваш ответ' : 'Добавьте комментарий')

  const onSubmit = async (data: CommentInput) => {
    if (isSubmitting || missing) return
    setError('')
    const result = await createComment(type, id, { text: data.text, parentId })
    if (typeof result === 'string') {
      onAccessError(result)
      return setError(errorMessages[result])
    }
    reset()
    onCreated(result)
  }

  return (
    <form
      className="flex min-w-0 flex-wrap items-end gap-x-1 border-t py-1"
      onSubmit={handleSubmit(onSubmit)}
    >
      <Label htmlFor={fieldId} className="sr-only">
        {label}
      </Label>
      <Textarea
        id={fieldId}
        rows={1}
        placeholder={label + '…'}
        readOnly={isSubmitting}
        aria-invalid={!!errors.text}
        className="max-h-32 min-h-11 flex-1 resize-none border-0 px-1 py-3 text-base shadow-none focus-visible:ring-0 md:text-sm dark:bg-transparent"
        {...register('text')}
      />
      <Button
        type="submit"
        variant="ghost"
        disabled={isSubmitting || missing}
        className="h-11 font-semibold text-link"
      >
        {t(isSubmitting ? 'Отправка…' : 'Опубликовать')}
      </Button>
      {(errors.text || error) && (
        <p role="alert" className="w-full text-destructive">
          {t(errors.text?.message ?? error)}
        </p>
      )}
    </form>
  )
}
