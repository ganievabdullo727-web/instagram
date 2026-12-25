import LogoutButton from '@/features/account/LogoutButton'
import Link from 'next/link'
import { Aperture, Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { navItems, accountItems } from './nav-items'
import { cn } from '@/lib/utils'
import { useText } from '@/features/preferences/PreferencesProvider'
import NavItem from './NavItem'
import ThemeToggle from './ThemeToggle'

export default function Sidebar({ username, inFlow }: { username?: string; inFlow: boolean }) {
  const { t } = useText()
  return (
    <aside
      className={cn(
        inFlow ? 'sticky top-0 h-dvh' : 'fixed inset-y-0 left-0',
        'z-40 hidden w-18 shrink-0 flex-col overflow-x-hidden overflow-y-auto border-r bg-background px-3 py-5 whitespace-nowrap motion-safe:transition-[width] motion-safe:duration-150 md:flex [&_[data-sidebar-label]]:hidden hover:w-61 hover:[&_[data-sidebar-label]]:block has-[:focus-visible]:w-61 has-[:focus-visible]:[&_[data-sidebar-label]]:block has-[[data-state=open]]:w-61 has-[[data-state=open]]:[&_[data-sidebar-label]]:block',
      )}
    >
      <div className="mb-3 flex h-12 shrink-0 items-center gap-4 px-3">
        <Aperture aria-hidden="true" className="size-6 shrink-0" strokeWidth={1.75} />
        <span data-sidebar-label className="text-xl font-semibold tracking-tight">
          Instagram
        </span>
      </div>
      <nav aria-label={t('Главное меню')} className="mb-4 flex flex-col gap-1">
        {navItems.map((el) => (
          <NavItem key={el.id} item={el} username={username} />
        ))}
      </nav>
      <div className="mt-auto grid gap-1">
        <ThemeToggle />
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              aria-label={t('Ещё')}
              variant="ghost"
              className="h-12 shrink-0 justify-start gap-4 px-3! text-base font-normal"
            >
              <Menu className="size-6!" />
              <span data-sidebar-label>{t('Ещё')}</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" side="top" className="w-56 p-2">
            {accountItems.map((el) => (
              <DropdownMenuItem key={el.id} asChild>
                <Link href={el.href} className="min-h-11 gap-3">
                  <el.icon />
                  {t(el.label)}
                </Link>
              </DropdownMenuItem>
            ))}
            <DropdownMenuItem asChild>
              <Link href="/settings/password" className="min-h-11">
                {t('Смена пароля')}
              </Link>
            </DropdownMenuItem>
            <LogoutButton menu />
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </aside>
  )
}
