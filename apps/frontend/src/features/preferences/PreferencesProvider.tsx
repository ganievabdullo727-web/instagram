'use client'

import { createContext, useContext, useEffect, type ReactNode } from 'react'
import { ThemeProvider } from 'next-themes'
import { translate, type Language, type TextValues } from './language'

const LanguageContext = createContext<Language>('ru')

// Дар client component: const { t } = useText()
export function useText() {
  const language = useContext(LanguageContext)
  const t = (text: string, values?: TextValues) => translate(language, text, values)
  return { language, t }
}

interface PreferencesProviderProps {
  language: Language
  // true танҳо дар app/layout.tsx, ки <html> suppressHydrationWarning дорад.
  inLayout?: boolean
  children: ReactNode
}

// Забон аз сервер меояд, темаро next-themes нигоҳ медорад. ThemeProvider-и дарунӣ чизеро иваз намекунад.
// next-themes саҳифаро пеш аз нишон додан ранг мекунад. Берун аз layout React огоҳӣ медод,
// барои ҳамин он ҷо хомӯш аст ва тема баъди кушодани саҳифа меояд.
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
