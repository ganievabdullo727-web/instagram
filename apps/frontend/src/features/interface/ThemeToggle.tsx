'use client'

import { Moon, Sun } from 'lucide-react'
import { useTheme } from 'next-themes'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

export default function ThemeToggle({ mobile = false }: { mobile?: boolean }) {
  const { resolvedTheme, setTheme } = useTheme()
  const { t } = useText()
  const label = t('Переключить тему')

  return (
    <Button
      type="button"
      variant="ghost"
      aria-label={label}
      title={label}
      className={mobile ? 'size-11' : 'h-12 justify-start gap-4 px-3! text-base font-normal'}
      onClick={() => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark')}
    >
      <Moon aria-hidden="true" className="size-6! dark:hidden" strokeWidth={1.75} />
      <Sun aria-hidden="true" className="hidden size-6! dark:block" strokeWidth={1.75} />
      {!mobile && <span data-sidebar-label>{t('Тема')}</span>}
    </Button>
  )
}
