import Link from 'next/link'
import {
  Ban,
  Bell,
  ChevronRight,
  KeyRound,
  Palette,
  ShieldCheck,
  Star,
  Trash2,
  UserRound,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/features/account/account.server'
import LogoutButton from '@/features/account/LogoutButton'
import { getText } from '@/features/preferences/preferences.server'

const settingsLinks = [
  { href: '/settings/profile', label: 'Редактировать профиль', icon: UserRound },
  { href: '/settings/password', label: 'Смена пароля', icon: KeyRound },
  { href: '/settings/notifications', label: 'Уведомления', icon: Bell },
  { href: '/settings/preferences', label: 'Язык и тема', icon: Palette },
  { href: '/settings/close-friends', label: 'Близкие друзья', icon: Star },
  { href: '/settings/blocked', label: 'Заблокированные', icon: Ban },
  { href: '/settings/delete', label: 'Удаление аккаунта', icon: Trash2 },
]
const adminLink = { href: '/admin', label: 'Панель администратора', icon: ShieldCheck }

export default async function SettingsPage() {
  const t = await getText()
  const user = await getCurrentUser()
  const links = user?.role === 'ADMIN' ? [adminLink, ...settingsLinks] : settingsLinks
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">{t('Настройки')}</h1>
      <nav aria-label={t('Разделы настроек')} className="grid gap-1 rounded-xl border p-1">
        {links.map(({ href, label, icon: Icon }) => (
          <Button
            key={href}
            asChild
            variant="ghost"
            className="h-auto min-h-11 justify-start whitespace-normal"
          >
            <Link href={href}>
              <Icon aria-hidden="true" />
              <span className="flex-1 text-left">{t(label)}</span>
              <ChevronRight className="text-muted-foreground" aria-hidden="true" />
            </Link>
          </Button>
        ))}
      </nav>
      <LogoutButton />
    </main>
  )
}
