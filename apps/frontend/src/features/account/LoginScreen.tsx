'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { LoginInput } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import AccountLayout from './AccountLayout'
import { login } from './account.api'
import FormField from './FormField'
import FormSubmit from './FormSubmit'

const schema = z.object({
  login: z.string().trim().min(1, 'Введите логин.').max(200, 'Не больше 200 символов.'),
  password: z.string().min(1, 'Введите пароль.').max(200, 'Не больше 200 символов.'),
})

export default function LoginScreen() {
  const { t } = useText()
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: LoginInput) => {
    setError('')
    const result = await login(data)
    if (typeof result === 'string') return setError(errorMessages[result])
    window.location.replace(result.role === 'ADMIN' ? '/admin' : '/')
  }

  return (
    <AccountLayout title="Войти в Instagram">
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => setError('')}
        className="flex flex-col gap-4"
      >
        <FormField
          id="login"
          label="Имя пользователя или электронный адрес"
          autoComplete="username"
          disabled={isSubmitting}
          error={errors.login?.message}
          {...register('login')}
        />
        <FormField
          id="password"
          type="password"
          label="Пароль"
          autoComplete="current-password"
          disabled={isSubmitting}
          error={errors.password?.message}
          {...register('password')}
        />
        <FormSubmit label="Войти" saving={isSubmitting} error={error} />
      </form>
      <Button asChild variant="outline" className="h-11">
        <Link href="/register">{t('Создать новый аккаунт')}</Link>
      </Button>
    </AccountLayout>
  )
}
