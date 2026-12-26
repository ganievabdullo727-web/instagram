'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import type { RegisterInput } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import AccountLayout from './AccountLayout'
import { register as createAccount } from './account.api'
import FormField from './FormField'
import FormSubmit from './FormSubmit'

const schema = z.object({
  email: z
    .string()
    .trim()
    .pipe(z.email('Введите электронный адрес.').max(200, 'Не больше 200 символов.')),
  password: z.string().min(8, 'Минимум 8 символов.').max(200, 'Не больше 200 символов.'),
  fullName: z.string().trim().min(1, 'Введите имя и фамилию.').max(100, 'Не больше 100 символов.'),
  username: z
    .string()
    .min(1, 'Введите имя пользователя.')
    .max(30, 'Не больше 30 символов.')
    .regex(/^[a-zA-Z0-9._]+$/, 'Используйте латинские буквы, цифры, точку и подчёркивание.')
    .refine((name) => name !== '.' && name !== '..', 'Выберите другое имя пользователя.'),
})

export default function RegisterScreen() {
  const { t } = useText()
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<RegisterInput>({ resolver: zodResolver(schema) })

  const onSubmit = async (data: RegisterInput) => {
    setError('')
    const code = await createAccount(data)
    if (code) return setError(errorMessages[code])
    window.location.replace('/')
  }

  return (
    <AccountLayout title="Создайте аккаунт Instagram">
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => setError('')}
        className="flex flex-col gap-4"
      >
        <FormField
          id="email"
          type="email"
          label="Электронный адрес"
          autoComplete="email"
          disabled={isSubmitting}
          error={errors.email?.message}
          {...register('email')}
        />
        <FormField
          id="password"
          type="password"
          label="Пароль"
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors.password?.message}
          {...register('password')}
        />
        <FormField
          id="fullName"
          label="Имя и фамилия"
          autoComplete="name"
          disabled={isSubmitting}
          error={errors.fullName?.message}
          {...register('fullName')}
        />
        <FormField
          id="username"
          label="Имя пользователя"
          autoComplete="username"
          disabled={isSubmitting}
          error={errors.username?.message}
          {...register('username')}
        />
        <FormSubmit label="Создать" saving={isSubmitting} error={error} />
      </form>
      <Button asChild variant="secondary" className="h-11">
        <Link href="/login">{t('У меня уже есть аккаунт')}</Link>
      </Button>
    </AccountLayout>
  )
}
