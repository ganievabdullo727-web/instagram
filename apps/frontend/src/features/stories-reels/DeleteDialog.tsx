'use client'

import { useState } from 'react'
import { Ellipsis } from 'lucide-react'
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
import { deleteReel, deleteStory } from './stories-reels.api'

interface DeleteDialogProps {
  id: string
  type: 'STORY' | 'REEL'
  onDeleted: () => void
  onPause?: (open: boolean) => void
}

export default function DeleteDialog({ id, type, onDeleted, onPause }: DeleteDialogProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleOpen = (value: boolean) => {
    if (saving) return
    setError('')
    setOpen(value)
    onPause?.(value)
  }

  const handleDelete = async () => {
    if (saving) return
    setSaving(true)
    const code = type === 'STORY' ? await deleteStory(id) : await deleteReel(id)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setOpen(false)
    onDeleted()
  }

  return (
    <AlertDialog open={open} onOpenChange={handleOpen}>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="icon" aria-label={t('Ещё')} className="size-11">
          <Ellipsis className="size-6" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t(type === 'STORY' ? 'Удалить историю?' : 'Удалить Reel?')}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t('Восстановить публикацию будет нельзя.')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving} className="h-11 md:h-9">
            {t('Отмена')}
          </AlertDialogCancel>
          <Button
            variant="destructive"
            className="h-11 md:h-9"
            disabled={saving}
            onClick={handleDelete}
          >
            {t(saving ? 'Удаление…' : 'Удалить')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
