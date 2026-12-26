'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { ErrorCode } from '@instagram/shared'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { deleteComment } from './comments.api'

interface DialogDeleteCommentProps {
  commentId: string
  onDeleted: () => void
  onAccessError: (code: ErrorCode) => void
}

export default function DialogDeleteComment({
  commentId,
  onDeleted,
  onAccessError,
}: DialogDeleteCommentProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleOpen = (value: boolean) => {
    if (saving) return
    setError('')
    setOpen(value)
  }

  const handleDelete = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await deleteComment(commentId)
    setSaving(false)
    if (code) {
      onAccessError(code)
      return setError(errorMessages[code])
    }
    onDeleted()
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpen}>
      <AlertDialogTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('Удалить комментарий')}
          className="size-11 md:size-9"
        >
          <Trash2 className="size-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('Удалить комментарий?')}</AlertDialogTitle>
          <AlertDialogDescription>{t('Восстановить текст не получится.')}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>{t('Отмена')}</AlertDialogCancel>
          <Button variant="destructive" disabled={saving} onClick={handleDelete}>
            {t(saving ? 'Удаление…' : 'Удалить')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
