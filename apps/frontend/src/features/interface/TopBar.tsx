import { accountItems, navItems } from './nav-items'
import { useText } from '@/features/preferences/PreferencesProvider'
import NavItem from './NavItem'
import ThemeToggle from './ThemeToggle'

export default function TopBar({ ownProfile }: { ownProfile: boolean }) {
  const { t } = useText()
  const items = navItems.filter((el) => el.top).sort((a, b) => (a.top ?? 0) - (b.top ?? 0))
  return (
    <header className="fixed inset-x-0 top-0 z-40 flex h-11 items-center justify-between border-b bg-background pr-1 pl-4 md:hidden">
      <span className="text-xl font-semibold tracking-tight">Instagram</span>
      <nav className="flex" aria-label={t('Поиск и сообщения')}>
        <ThemeToggle mobile />
        {items.map((el) => (
          <NavItem key={el.id} item={el} mobile />
        ))}
        {ownProfile && <NavItem item={accountItems[0]} mobile />}
      </nav>
    </header>
  )
}
