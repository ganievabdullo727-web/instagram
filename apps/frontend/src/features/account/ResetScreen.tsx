'use client'

import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { errorMessages } from '@/lib/error-messages'
import AccountLayout from './AccountLayout'
import { resetPassword } from './account.api'
import FormField from './FormField'
import FormSubmit from './FormSubmit'
import { newPasswordFields, samePassword, samePasswordError } from './password-schema'

const schema = z.object(newPasswordFields).refine(samePassword, samePasswordError)
type ResetForm = z.infer<typeof schema>

// Баъди линки почта: пароли нав бе пароли кӯҳна.
export default function ResetScreen() {
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetForm>({ resolver: zodResolver(schema) })

  const onSubmit = async ({ newPassword }: ResetForm) => {
    setError('')
    const code = await resetPassword(newPassword)
    if (code === 'FORBIDDEN') return setError('Ссылка устарела. Запросите новую.')
    if (code) return setError(errorMessages[code])
    window.location.replace('/')
  }

  return (
    <AccountLayout title="Новый пароль" text="Ссылка действует 15 минут.">
      <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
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
        <FormSubmit label="Сохранить пароль" saving={isSubmitting} error={error} />
      </form>
    </AccountLayout>
  )
}
