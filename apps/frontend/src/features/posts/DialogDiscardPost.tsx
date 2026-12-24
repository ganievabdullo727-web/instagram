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

interface DialogDiscardPostProps {
  open: boolean
  onClose: () => void
  onDiscard: () => void
}

export default function DialogDiscardPost({ open, onClose, onDiscard }: DialogDiscardPostProps) {
  return (
    <AlertDialog open={open} onOpenChange={onClose}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Удалить черновик?</AlertDialogTitle>
          <AlertDialogDescription>
            Выбранные файлы и описание будут убраны из формы.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="h-11 md:h-9">Отмена</AlertDialogCancel>
          <Button variant="destructive" className="h-11 md:h-9" onClick={onDiscard}>
            Удалить черновик
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
