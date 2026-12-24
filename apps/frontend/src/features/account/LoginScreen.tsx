'use client'
import React, { useState } from 'react'
import Link from 'next/link'
import type { LoginInput } from '@instagram/shared'
import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Label } from '@/components/ui/label'
import { Input } from '@/components/ui/input'
import PasswordInput from './PasswordInput'
import { errorMessages } from '@/lib/error-messages'
import { login } from './account.api'

const schema = z.object({
  login: z.string().trim().min(1, 'Введите логин.').max(200, 'Не больше 200 символов.'),
  password: z.string().min(1, 'Введите пароль.').max(200, 'Не больше 200 символов.'),
})

export default function LoginScreen() {
  const [error, setError] = useState('')
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput>({ resolver: zodResolver(schema) })
  const onSubmit = async (data: LoginInput) => {
    setError('')
    const code = await login(data)
    if (code) return setError(errorMessages[code])
    window.location.replace('/')
  }

  return (
    <section className="mx-auto flex w-full max-w-[590px] flex-col gap-6 px-5 py-10 md:py-16">
      {/* Заголовок */}
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold">Войти в Instagram</h1>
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
          <Label htmlFor="login">Имя пользователя или электронный адрес</Label>
          <Input
            id="login"
            type="text"
            autoComplete="username"
            disabled={isSubmitting}
            aria-invalid={errors.login !== undefined}
            aria-describedby={errors.login ? 'login-error' : undefined}
            className="h-14 rounded-2xl px-4 text-base md:text-sm"
            {...register('login')}
          />
          {errors.login && (
            <p id="login-error" role="alert" className="text-sm text-destructive">
              {errors.login.message}
            </p>
          )}
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Пароль</Label>
          <PasswordInput
            id="password"
            autoComplete="current-password"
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
          {isSubmitting ? 'Подождите…' : 'Войти'}
        </Button>
      </form>
      <Button asChild variant="outline" className="h-11 rounded-full border-primary text-primary">
        <Link href="/register">Создать новый аккаунт</Link>
      </Button>
    </section>
  )
}
