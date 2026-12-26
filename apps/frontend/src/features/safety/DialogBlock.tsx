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
import { toggleBlock } from './safety.api'

interface DialogBlockProps {
  user: { id: string; username: string }
  blocked: boolean
  onDone: () => void
  onClose: () => void
}

export default function DialogBlock({ user, blocked, onDone, onClose }: DialogBlockProps) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const name = user.username

  const handleBlock = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code = await toggleBlock(user.id, blocked)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    onDone()
    onClose()
  }

  return (
    <AlertDialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {t(blocked ? 'Разблокировать {name}?' : 'Заблокировать {name}?', { name })}
          </AlertDialogTitle>
          <AlertDialogDescription>
            {t(
              blocked
                ? 'Вы снова сможете видеть друг друга. Подписки не вернутся.'
                : 'Вы не увидите друг друга, подписки исчезнут. Человек об этом не узнает.',
            )}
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
            variant={blocked ? 'default' : 'destructive'}
            className="h-11 md:h-9"
            disabled={saving}
            onClick={handleBlock}
          >
            {t(blocked ? 'Разблокировать' : 'Заблокировать')}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
