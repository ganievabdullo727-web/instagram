'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ChevronDown } from 'lucide-react'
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
import { cn } from '@/lib/utils'
import { removeFollower, toggleFollow } from './access.api'

interface DialogEndFollowProps {
  userId: string
  username: string
  action: 'cancel' | 'unfollow' | 'remove'
  onRemove?: () => void
}

const labels = {
  cancel: {
    trigger: 'Запрос отправлен',
    confirm: 'Отменить запрос',
    description: 'Чтобы подписаться, понадобится отправить запрос снова.',
  },
  unfollow: {
    trigger: 'Подписки',
    confirm: 'Отписаться',
    description: 'Пользователь исчезнет из ваших подписок.',
  },
  remove: {
    trigger: 'Удалить',
    confirm: 'Удалить',
    description: 'Пользователь исчезнет из ваших подписчиков.',
  },
}

export default function DialogEndFollow({
  userId,
  username,
  action,
  onRemove,
}: DialogEndFollowProps) {
  const { t } = useText()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const label = labels[action]
  const handleConfirm = async () => {
    setSaving(true)
    const code =
      action === 'remove' ? await removeFollower(userId) : await toggleFollow(userId, true)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setOpen(false)
    onRemove?.()
    router.refresh()
  }
  return (
    <AlertDialog
      open={open}
      onOpenChange={(value) => {
        if (!saving) {
          setError('')
          setOpen(value)
        }
      }}
    >
      <AlertDialogTrigger asChild>
        <Button
          type="button"
          variant="secondary"
          className={cn('min-h-11 font-semibold md:min-h-9', action !== 'remove' && 'w-full')}
        >
          {t(label.trigger)}
          {action === 'unfollow' && <ChevronDown aria-hidden />}
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-[400px] rounded-2xl">
        <AlertDialogHeader>
          <AlertDialogTitle className="wrap-anywhere">
            {t(label.confirm)} · @{username}?
          </AlertDialogTitle>
          <AlertDialogDescription>{t(label.description)}</AlertDialogDescription>
        </AlertDialogHeader>
        {error && (
          <p className="text-sm text-destructive" role="alert">
            {t(error)}
          </p>
        )}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={saving} className="min-h-11">
            {t('Отмена')}
          </AlertDialogCancel>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 font-semibold text-destructive"
            disabled={saving}
            onClick={handleConfirm}
          >
            {t(label.confirm)}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
