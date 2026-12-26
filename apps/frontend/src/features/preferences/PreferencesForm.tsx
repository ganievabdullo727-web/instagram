'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useTheme } from 'next-themes'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { languageCookie } from './language'
import { useText } from './PreferencesProvider'

// Номи забонҳо тарҷума намешавад: ҳар кас забони худашро мешиносад.
const languages = [
  { id: 'ru', title: 'Русский' },
  { id: 'en', title: 'English' },
]
const themes = [
  { id: 'light', title: 'Светлая' },
  { id: 'dark', title: 'Тёмная' },
  { id: 'system', title: 'Как на устройстве' },
]
const year = 365 * 24 * 60 * 60

export default function PreferencesForm() {
  const router = useRouter()
  const { language, t } = useText()
  const { theme, setTheme } = useTheme()
  // Темаро танҳо браузер медонад, барои ҳамин нишона баъди кушодани саҳифа мебарояд.
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setReady(true))
    return () => clearTimeout(timer)
  }, [])

  const handleLanguage = (value: string) => {
    document.cookie = `${languageCookie}=${value}; path=/; max-age=${year}; samesite=lax`
    router.refresh()
  }

  return (
    <>
      {/* Забон */}
      <section className="flex flex-col gap-2">
        <h2 id="language-title" className="text-base font-semibold">
          {t('Язык приложения')}
        </h2>
        <p className="text-muted-foreground">
          {t(
            'Текст на кнопках, заголовки и другой текст в Instagram — на языке, который вы предпочитаете.',
          )}
        </p>
        <RadioGroup
          value={language}
          onValueChange={handleLanguage}
          aria-labelledby="language-title"
          className="gap-0"
        >
          {languages.map((el) => (
            <Label
              key={el.id}
              htmlFor={'language-' + el.id}
              className="flex min-h-12 items-center justify-between rounded-lg px-3 text-base font-normal hover:bg-accent"
            >
              {el.title}
              <RadioGroupItem id={'language-' + el.id} value={el.id} className="size-6" />
            </Label>
          ))}
        </RadioGroup>
      </section>
      {/* Ранги экран */}
      <section className="flex flex-col gap-2">
        <h2 id="theme-title" className="text-base font-semibold">
          {t('Тема')}
        </h2>
        <p className="text-muted-foreground">
          {t('Системная тема меняется вместе с темой устройства.')}
        </p>
        <RadioGroup
          value={ready ? (theme ?? 'system') : ''}
          onValueChange={setTheme}
          aria-labelledby="theme-title"
          className="gap-0"
        >
          {themes.map((el) => (
            <Label
              key={el.id}
              htmlFor={'theme-' + el.id}
              className="flex min-h-12 items-center justify-between rounded-lg px-3 text-base font-normal hover:bg-accent"
            >
              {t(el.title)}
              <RadioGroupItem id={'theme-' + el.id} value={el.id} className="size-6" />
            </Label>
          ))}
        </RadioGroup>
      </section>
    </>
  )
}
