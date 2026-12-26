'use client'

import { useState } from 'react'
import type { ErrorCode } from '@instagram/shared'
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

interface DialogConfirmProps {
  title: string
  text: string
  label: string
  onConfirm: () => Promise<ErrorCode | undefined>
  onClose: () => void
}

// «Аниқ мехоҳӣ?» барои амалҳои админ.
export default function DialogConfirm({
  title,
  text,
  label,
  onConfirm,
  onClose,
}: DialogConfirmProps) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleConfirm = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await onConfirm()
    setSaving(false)
    if (code) return setError(errorMessages[code])
    onClose()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          <AlertDialogDescription>{t(text)}</AlertDialogDescription>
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
            onClick={handleConfirm}
          >
            {t(label)}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
