'use client'

import type { ReactNode } from 'react'
import { useText } from '@/features/preferences/PreferencesProvider'

interface AccountLayoutProps {
  title: string
  text?: string
  children: ReactNode
}

const demoText =
  'Учебный проект. Не вводите пароль от настоящего Instagram. Используйте вымышленные данные.'

// Як намуд барои вход, регистрация ва парол.
export default function AccountLayout({ title, text = demoText, children }: AccountLayoutProps) {
  const { t } = useText()
  return (
    <section className="mx-auto flex w-full max-w-sm flex-col gap-6 px-5 py-10 md:py-16">
      <header className="flex flex-col gap-2">
        <h1 className="text-2xl font-semibold text-balance">{t(title)}</h1>
        <p className="text-sm text-muted-foreground">{t(text)}</p>
      </header>
      {children}
    </section>
  )
}
