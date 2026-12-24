'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import type { RegisterInput } from '@instagram/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import PasswordInput from './PasswordInput'
import { errorMessages } from '@/lib/error-messages'
import { register as createAccount } from './account.api'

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
    <section className="mx-auto flex w-full max-w-[590px] flex-col gap-6 px-5 py-10 md:py-16">
      {/* Заголовок */}
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Создайте аккаунт Instagram</h1>
        <p className="text-sm text-muted-foreground">
          Учебный проект. Не вводите пароль от настоящего Instagram. Используйте вымышленные данные.
        </p>
      </header>
      {/* Поля */}
      <form
        noValidate
        onSubmit={handleSubmit(onSubmit)}
        onChange={() => {
          setError('')
        }}
        className="flex flex-col gap-4"
      >
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">Электронный адрес</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            disabled={isSubmitting}
            aria-invalid={errors.email !== undefined}
            aria-describedby={errors.email ? 'email-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('email')}
          />
          {errors.email && (
            <p id="email-error" role="alert" className="text-sm text-destructive">
              {errors.email.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Пароль</Label>
          <PasswordInput
            id="password"
            autoComplete="new-password"
            disabled={isSubmitting}
            aria-invalid={errors.password !== undefined}
            aria-describedby={errors.password ? 'password-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('password')}
          />
          {errors.password && (
            <p id="password-error" role="alert" className="text-sm text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="fullName">Имя и фамилия</Label>
          <Input
            id="fullName"
            type="text"
            autoComplete="name"
            disabled={isSubmitting}
            aria-invalid={errors.fullName !== undefined}
            aria-describedby={errors.fullName ? 'fullName-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('fullName')}
          />
          {errors.fullName && (
            <p id="fullName-error" role="alert" className="text-sm text-destructive">
              {errors.fullName.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="username">Имя пользователя</Label>
          <Input
            id="username"
            type="text"
            autoComplete="username"
            disabled={isSubmitting}
            aria-invalid={errors.username !== undefined}
            aria-describedby={errors.username ? 'username-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('username')}
          />
          {errors.username && (
            <p id="username-error" role="alert" className="text-sm text-destructive">
              {errors.username.message}
            </p>
          )}
        </div>
        {/* Отправка */}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}

        <Button
          type="submit"
          className="h-11 rounded-full text-sm font-semibold"
          disabled={isSubmitting}
        >
          {isSubmitting ? 'Подождите…' : 'Отправить'}
        </Button>
      </form>
      <Button asChild variant="secondary" className="h-11 rounded-full">
        <Link href="/login">У меня уже есть аккаунт</Link>
      </Button>
    </section>
  )
}
