'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import AccountLayout from './AccountLayout'
import { requestRecovery } from './account.api'
import FormField from './FormField'
import FormSubmit from './FormSubmit'

// Паролро фаромӯш кард: линк ба почта меравад.
export default function ForgotScreen() {
  const { t } = useText()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    const code = await requestRecovery(email)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setSent(true)
  }

  return (
    <AccountLayout
      title="Восстановление пароля"
      text="Пришлём на почту ссылку. Откройте её в этом же браузере и придумайте новый пароль."
    >
      {!sent && (
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <FormField
            id="email"
            type="email"
            label="Электронный адрес"
            autoComplete="email"
            required
            disabled={saving}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
          <FormSubmit label="Прислать ссылку" saving={saving} error={error} />
        </form>
      )}
      {sent && (
        <p role="status" className="rounded-xl border p-4">
          {t('Если такой аккаунт есть, письмо уже в пути. Проверьте и папку «Спам».')}
        </p>
      )}
      <Button asChild variant="ghost" className="h-11">
        <Link href="/login">{t('Вернуться ко входу')}</Link>
      </Button>
    </AccountLayout>
  )
}
