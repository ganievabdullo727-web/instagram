import LogoutButton from '@/features/account/LogoutButton'
import Link from 'next/link'
import { Menu } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { navItems, accountItems } from './nav-items'
import NavItem from './NavItem'

export default function Sidebar({ username }: { username?: string }) {
  return (
    <aside className="fixed inset-y-0 left-0 z-40 hidden w-18 flex-col overflow-y-auto border-r bg-background px-3 py-5 md:flex min-[1264px]:w-61">
      <div className="mb-7 hidden px-3 py-3 text-2xl font-semibold tracking-tight min-[1264px]:block">
        Instagram
      </div>
      <nav aria-label="Главное меню" className="mb-4 flex flex-col gap-1">
        {navItems.map((el) => (
          <NavItem key={el.id} item={el} username={username} />
        ))}
      </nav>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            aria-label="Ещё"
            variant="ghost"
            className="mt-auto h-12 shrink-0 justify-start gap-4 px-3! text-base font-normal"
          >
            <Menu className="size-6!" />
            <span className="hidden min-[1264px]:inline">Ещё</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side="top" className="w-56 p-2">
          {accountItems.map((el) => (
            <DropdownMenuItem key={el.id} asChild>
              <Link href={el.href} className="min-h-11 gap-3">
                <el.icon />
                {el.label}
              </Link>
            </DropdownMenuItem>
          ))}
          <DropdownMenuItem asChild>
            <Link href="/settings/password" className="min-h-11">
              Смена пароля
            </Link>
          </DropdownMenuItem>
          <LogoutButton menu />
        </DropdownMenuContent>
      </DropdownMenu>
    </aside>
  )
}
