'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import AccountLayout from './AccountLayout'
import { changePassword } from './account.api'
import FormField from './FormField'
import FormSubmit from './FormSubmit'

const schema = z
  .object({
    currentPassword: z
      .string()
      .min(1, 'Введите текущий пароль.')
      .max(200, 'Не больше 200 символов.'),
    newPassword: z.string().min(8, 'Минимум 8 символов.').max(200, 'Не больше 200 символов.'),
    confirmPassword: z.string().min(1, 'Повторите новый пароль.'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Пароли не совпадают.',
  })
type PasswordForm = z.infer<typeof schema>

export default function PasswordScreen() {
  const { t } = useText()
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({ resolver: zodResolver(schema) })

  const onSubmit = async ({ currentPassword, newPassword }: PasswordForm) => {
    setError('')
    const code = await changePassword({ currentPassword, newPassword })
    if (code) return setError(errorMessages[code])
    reset()
    setSaved(true)
  }

  return (
    <AccountLayout title="Смена пароля">
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => {
          setSaved(false)
          setError('')
        }}
        className="flex flex-col gap-4"
      >
        <FormField
          id="currentPassword"
          type="password"
          label="Текущий пароль"
          passwordLabel="текущий пароль"
          autoComplete="current-password"
          disabled={isSubmitting}
          error={errors.currentPassword?.message}
          {...register('currentPassword')}
        />
        <FormField
          id="newPassword"
          type="password"
          label="Новый пароль"
          passwordLabel="новый пароль"
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors.newPassword?.message}
          {...register('newPassword')}
        />
        <FormField
          id="confirmPassword"
          type="password"
          label="Повторите новый пароль"
          passwordLabel="повторный ввод пароля"
          autoComplete="new-password"
          disabled={isSubmitting}
          error={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />
        {saved && <p role="status">{t('Пароль изменён.')}</p>}
        <FormSubmit label="Изменить пароль" saving={isSubmitting} error={error} />
      </form>
    </AccountLayout>
  )
}
