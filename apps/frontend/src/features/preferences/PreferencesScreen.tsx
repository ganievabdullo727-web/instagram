import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/features/account/account.server'
import { getLanguage, getText } from './preferences.server'
import PreferencesForm from './PreferencesForm'
import PreferencesProvider from './PreferencesProvider'

export default async function PreferencesScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const t = await getText()

  return (
    <PreferencesProvider language={await getLanguage()}>
      {/* Заголовок */}
      <header className="relative flex h-11 items-center justify-center md:justify-start md:gap-2">
        <Button
          variant="ghost"
          size="icon"
          className="absolute left-0 size-11 md:static md:size-9"
          asChild
        >
          <Link href="/settings" aria-label={t('К настройкам')}>
            <ChevronLeft className="size-6" />
          </Link>
        </Button>
        <h1 className="text-base font-semibold md:text-xl">{t('Язык и тема')}</h1>
      </header>
      {/* Настройки */}
      <PreferencesForm />
    </PreferencesProvider>
  )
}
