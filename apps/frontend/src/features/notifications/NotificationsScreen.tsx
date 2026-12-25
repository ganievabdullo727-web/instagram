import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/features/account/account.server'
import PreferencesProvider from '@/features/preferences/PreferencesProvider'
import { getLanguage, getText } from '@/features/preferences/preferences.server'
import NotificationsList from './NotificationsList'
import { getNotifications } from './notifications.server'

export default async function NotificationsScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const t = await getText()
  const page = await getNotifications()

  return (
    <PreferencesProvider language={await getLanguage()}>
      {/* Заголовок */}
      <header className="relative flex h-12 items-center justify-center md:justify-start">
        <Button variant="ghost" size="icon" className="absolute left-1 size-11 md:hidden" asChild>
          <Link href="/" aria-label={t('На главную')}>
            <ChevronLeft className="size-6" />
          </Link>
        </Button>
        <h1 className="text-base font-semibold md:text-2xl">{t('Уведомления')}</h1>
      </header>
      {/* Список */}
      <NotificationsList initialPage={page} username={user.username} />
    </PreferencesProvider>
  )
}
