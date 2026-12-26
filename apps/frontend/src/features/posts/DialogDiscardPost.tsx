'use client'

import { Button } from '@/components/ui/button'
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogFooter,
  AlertDialogHeader,
} from '@/components/ui/alert-dialog'
import { useText } from '@/features/preferences/PreferencesProvider'

interface DialogDiscardPostProps {
  open: boolean
  onClose: () => void
  onDiscard: () => void
}

export default function DialogDiscardPost({ open, onClose, onDiscard }: DialogDiscardPostProps) {
  const { t } = useText()
  return (
    <AlertDialog open={open} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t('Удалить черновик?')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('Выбранные файлы и описание будут убраны из формы.')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 md:h-9">{t('Отмена')}</AlertDialogCancel>
          <Button variant="destructive" className="h-11 md:h-9" onClick={onDiscard}>
            {t('Удалить черновик')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
