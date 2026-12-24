import Link from 'next/link'
import { Button } from '@/components/ui/button'
import LogoutButton from '@/features/account/LogoutButton'

export default function SettingsPage() {
  return (
    <main className="mx-auto flex w-full max-w-md flex-col gap-4 p-6">
      <h1 className="text-xl font-semibold">Настройки</h1>
      <Button asChild variant="secondary" className="h-11">
        <Link href="/settings/password">Смена пароля</Link>
      </Button>
      <LogoutButton />
    </main>
  )
}
