import Link from 'next/link'
import { ChevronRight, KeyRound, UserRound } from 'lucide-react'
import { Button } from '@/components/ui/button'
import LogoutButton from '@/features/account/LogoutButton'

const settingsLinks = [
  { href: '/settings/profile', label: 'Редактировать профиль', icon: UserRound },
  { href: '/settings/password', label: 'Смена пароля', icon: KeyRound },
]

export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Настройки</h1>
      <nav aria-label="Разделы настроек" className="grid gap-1 rounded-xl border p-1">
        {settingsLinks.map(({ href, label, icon: Icon }) => (
          <Button
            key={href}
            asChild
            variant="ghost"
            className="h-auto min-h-11 justify-start whitespace-normal"
          >
            <Link href={href}>
              <Icon aria-hidden="true" />
              <span className="flex-1 text-left">{label}</span>
              <ChevronRight className="text-muted-foreground" aria-hidden="true" />
            </Link>
          </Button>
        ))}
      </nav>
      <LogoutButton />
    </main>
  )
}
