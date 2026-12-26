'use client'

import { useText } from '@/features/preferences/PreferencesProvider'
import { navItems } from './nav-items'
import NavItem from './NavItem'

export default function BottomNav({ username }: { username?: string }) {
  const { t } = useText()
  const items = navItems.filter((el) => el.bottom).sort((a, b) => (a.bottom ?? 0) - (b.bottom ?? 0))
  return (
    <nav
      aria-label={t('Главное меню')}
      className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-around border-t bg-background pt-0.5 pb-[calc(3px+env(safe-area-inset-bottom))] md:hidden"
    >
      {items.map((el) => (
        <NavItem key={el.id} item={el} username={username} mobile />
      ))}
    </nav>
  )
}
