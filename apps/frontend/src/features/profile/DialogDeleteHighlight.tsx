'use client'

import { useState } from 'react'
import { Trash2 } from 'lucide-react'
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
import { deleteHighlight } from './highlights.api'

interface DialogDeleteHighlightProps {
  id: string
  onDeleted: () => void
}

export default function DialogDeleteHighlight({ id, onDeleted }: DialogDeleteHighlightProps) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleDelete = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const deleted = await deleteHighlight(id)
    setSaving(false)
    if (!deleted) return setError('Не удалось удалить подборку.')
    onDeleted()
  }

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          aria-label={t('Удалить')}
        >
          <Trash2 aria-hidden />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('Удалить подборку?')}</AlertDialogTitle>
          <AlertDialogDescription>{t('Истории останутся в архиве.')}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving}>{t('Отмена')}</AlertDialogCancel>
          <Button variant="destructive" disabled={saving} onClick={handleDelete}>
            {t('Удалить')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
