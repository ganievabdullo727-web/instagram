'use client'

import { useState } from 'react'
import type { DeleteFor, ErrorCode } from '@instagram/shared'
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'

interface DialogDeleteProps {
  title: string
  text: string
  confirmLabel?: string
  canDeleteForAll: boolean
  onConfirm: (target: DeleteFor) => Promise<ErrorCode | undefined>
  onClose: () => void
}

// Ду тарзи нест кардан: танҳо аз ман ё аз ҳама. Барои паём ва барои чат як равзана.
export default function DialogDelete({
  title,
  text,
  confirmLabel = 'Удалить у меня',
  canDeleteForAll,
  onConfirm,
  onClose,
}: DialogDeleteProps) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleConfirm = async (target: DeleteFor) => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await onConfirm(target)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    onClose()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{t(title)}</AlertDialogTitle>
          <AlertDialogDescription>{t(text)}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-destructive">
            {t(error)}
          </p>
        )}
        <AlertDialogFooter className="sm:flex-col-reverse">
          <AlertDialogCancel disabled={saving} className="h-11">
            {t('Отмена')}
          </AlertDialogCancel>
          <Button
            variant="outline"
            className="h-11"
            disabled={saving}
            onClick={() => handleConfirm('me')}
          >
            {t(confirmLabel)}
          </Button>
          {canDeleteForAll && (
            <Button
              variant="destructive"
              className="h-11"
              disabled={saving}
              onClick={() => handleConfirm('all')}
            >
              {t('Удалить у всех')}
            </Button>
          )}
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
