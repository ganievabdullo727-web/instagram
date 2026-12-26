'use client'

import { useState, type FormEvent } from 'react'
import BackHeader from '@/features/interface/BackHeader'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { disablePush } from '@/features/push/push'
import { errorMessages } from '@/lib/error-messages'
import { deleteAccount } from './account.api'
import FormField from './FormField'

// Аккаунт барои ҳамеша нест мешавад, барои ҳамин парол ё номро мепурсем.
export default function DeleteScreen() {
  const { t } = useText()
  const [value, setValue] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !value) return
    setSaving(true)
    setError('')
    const code = await deleteAccount(value)
    if (code) {
      setSaving(false)
      return setError(errorMessages[code])
    }
    await disablePush()
    window.location.replace('/login')
  }

  return (
    <section className="mx-auto grid w-full max-w-md gap-4 px-4 py-6">
      <BackHeader title="Удаление аккаунта" />
      <p>
        {t(
          'Публикации, Reels, истории, сообщения и подписки исчезнут навсегда. Вернуть их нельзя.',
        )}
      </p>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <FormField
          id="confirm"
          type="password"
          label="Ваш пароль"
          autoComplete="current-password"
          disabled={saving}
          error={error || undefined}
          value={value}
          onChange={(event) => setValue(event.target.value)}
        />
        <p className="text-sm text-muted-foreground">
          {t('Входите через Google или SMS и пароля нет? Введите своё имя пользователя.')}
        </p>
        <Button
          type="submit"
          variant="destructive"
          className="h-11 font-semibold"
          disabled={saving || !value}
        >
          {t(saving ? 'Удаление…' : 'Удалить аккаунт навсегда')}
        </Button>
      </form>
    </section>
  )
}
