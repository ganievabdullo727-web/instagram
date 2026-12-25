'use client'

import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { ThemeProvider } from 'next-themes'
import { translate, type Language, type TextValues } from './language'

const LanguageContext = createContext<Language>('ru')

// В клиентском компоненте: const { t } = useText()
export function useText() {
  const language = useContext(LanguageContext)
  const t = (text: string, values?: TextValues) => translate(language, text, values)
  return { language, t }
}

interface PreferencesProviderProps {
  language: Language
  // true только в app/layout.tsx, где у <html> есть suppressHydrationWarning.
  inLayout?: boolean
  children: ReactNode
}

// Язык приходит с сервера, тему хранит next-themes. Вложенный ThemeProvider ничего не меняет.
// Скрипт next-themes красит страницу до первого показа. Вне layout он вызвал бы предупреждение React,
// поэтому там отключён, и тема включается сразу после запуска страницы.
export default function PreferencesProvider({
  language,
  inLayout = false,
  children,
}: PreferencesProviderProps) {
  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <LanguageContext value={language}>
      <ThemeProvider
        attribute="class"
        defaultTheme="system"
        enableSystem
        scriptProps={inLayout ? undefined : { type: 'application/json' }}
      >
        {children}
      </ThemeProvider>
    </LanguageContext>
  )
}
