'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import AccountLayout from './AccountLayout'
import { requestSms, verifySms } from './account.api'
import FormField from './FormField'
import FormSubmit from './FormSubmit'

// Вход бо SMS: аввал рақам, баъд рамзи 6-рақама.
export default function PhoneScreen() {
  const { t } = useText()
  const [phone, setPhone] = useState('')
  const [code, setCode] = useState('')
  const [sent, setSent] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError('')
    const result = sent ? await verifySms(phone, code.trim()) : await requestSms(phone)
    setSaving(false)
    if (result) return setError(errorMessages[result])
    if (sent) return window.location.replace('/')
    setSent(true)
  }

  return (
    <AccountLayout
      title="Войти по SMS"
      text={
        sent
          ? 'Введите код из SMS. Он действует несколько минут.'
          : 'Введите номер с кодом страны, например +992 900 00 00 00.'
      }
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        {!sent && (
          <FormField
            id="phone"
            type="tel"
            label="Номер телефона"
            autoComplete="tel"
            required
            disabled={saving}
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
          />
        )}
        {sent && (
          <FormField
            id="code"
            label="Код из SMS"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            required
            autoFocus
            disabled={saving}
            value={code}
            onChange={(event) => setCode(event.target.value)}
          />
        )}
        <FormSubmit label={sent ? 'Войти' : 'Получить код'} saving={saving} error={error} />
      </form>
      {sent && (
        <Button
          variant="ghost"
          className="h-11"
          disabled={saving}
          onClick={() => {
            setSent(false)
            setCode('')
            setError('')
          }}
        >
          {t('Изменить номер')}
        </Button>
      )}
      <Button asChild variant="ghost" className="h-11">
        <Link href="/login">{t('Войти по паролю')}</Link>
      </Button>
    </AccountLayout>
  )
}
