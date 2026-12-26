'use client'

import { useState } from 'react'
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
import { clearSearchHistory } from './search.api'

interface DialogClearHistoryProps {
  onCleared: () => void
  onClose: () => void
  // Баъди пӯшидан фокусро ба куҷо бармегардонем.
  onFocus: () => void
}

export default function DialogClearHistory(props: DialogClearHistoryProps) {
  const { onCleared, onClose, onFocus } = props
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleClear = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await clearSearchHistory()
    setSaving(false)
    if (code) return setError(errorMessages[code])
    onCleared()
    onClose()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent
        aria-busy={saving}
        onCloseAutoFocus={(event) => {
          event.preventDefault()
          onFocus()
        }}
      >
        <AlertDialogHeader>
          <AlertDialogTitle>{t('Очистить историю поиска?')}</AlertDialogTitle>
          <AlertDialogDescription>
            {t('Все недавние запросы будут удалены.')}
          </AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving} className="min-h-11">
            {t('Отмена')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="destructive"
            className="min-h-11"
            disabled={saving}
            onClick={handleClear}
          >
            {t(saving ? 'Сохраняем…' : 'Очистить')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
