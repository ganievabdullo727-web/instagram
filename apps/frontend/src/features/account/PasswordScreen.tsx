'use client'
import React, { useState } from 'react'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import PasswordInput from './PasswordInput'
import { errorMessages } from '@/lib/error-messages'
import { changePassword } from './account.api'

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
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<PasswordForm>({ resolver: zodResolver(schema) })
  const onSubmit = async (data: PasswordForm) => {
    setError('')
    const code = await changePassword({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
    })
    if (code) return setError(errorMessages[code])
    reset()
    setSaved(true)
  }

  return (
    <section className="mx-auto flex w-full max-w-[590px] flex-col gap-6 px-5 py-10 md:py-16">
      {/* Заголовок */}
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Смена пароля</h1>
        <p className="text-sm text-muted-foreground">
          Учебный проект. Не вводите пароль от настоящего Instagram. Используйте вымышленные данные.
        </p>
      </header>
      {/* Поля */}
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => {
          setSaved(false)
          setError('')
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="currentPassword">Текущий пароль</Label>
          <PasswordInput
            id="currentPassword"
            passwordLabel="текущий пароль"
            autoComplete="current-password"
            disabled={isSubmitting}
            aria-invalid={errors.currentPassword !== undefined}
            aria-describedby={errors.currentPassword ? 'currentPassword-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('currentPassword')}
          />
          {errors.currentPassword && (
            <p id="currentPassword-error" role="alert" className="text-sm text-destructive">
              {errors.currentPassword.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="newPassword">Новый пароль</Label>
          <PasswordInput
            id="newPassword"
            passwordLabel="новый пароль"
            autoComplete="new-password"
            disabled={isSubmitting}
            aria-invalid={errors.newPassword !== undefined}
            aria-describedby={errors.newPassword ? 'newPassword-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('newPassword')}
          />
          {errors.newPassword && (
            <p id="newPassword-error" role="alert" className="text-sm text-destructive">
              {errors.newPassword.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="confirmPassword">Повторите новый пароль</Label>
          <PasswordInput
            id="confirmPassword"
            passwordLabel="повторный ввод пароля"
            autoComplete="new-password"
            disabled={isSubmitting}
            aria-invalid={errors.confirmPassword !== undefined}
            aria-describedby={errors.confirmPassword ? 'confirmPassword-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('confirmPassword')}
          />
          {errors.confirmPassword && (
            <p id="confirmPassword-error" role="alert" className="text-sm text-destructive">
              {errors.confirmPassword.message}
            </p>
          )}
        </div>
        {/* Отправка */}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {saved && <p role="status">Пароль изменён.</p>}
        <Button
          type="submit"
          className="h-11 rounded-full text-sm font-semibold"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Подождите…' : 'Изменить пароль'}
        </Button>
      </form>
    </section>
  )
}
