import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import UnreadBadge from '@/features/notifications/UnreadBadge'
import { cn } from '@/lib/utils'
import { useText } from '@/features/preferences/PreferencesProvider'
import CreateMenu from './CreateMenu'
import type { accountItems } from './nav-items'

interface NavItemProps {
  item: (typeof accountItems)[number]
  mobile?: boolean
  username?: string
}

export default function NavItem({ item, username, mobile = false }: NavItemProps) {
  const { t } = useText()
  const pathname = usePathname()
  const href = item.id === 'profile' && username ? '/profile/' + username : item.href
  const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/'))
  const content = (
    <>
      <span className="relative flex shrink-0">
        <item.icon className="size-6!" strokeWidth={active ? 2.25 : 1.75} aria-hidden="true" />
        {item.id === 'direct' && <UnreadBadge kind="chats" />}
        {item.id === 'notifications' && <UnreadBadge kind="notifications" />}
      </span>
      {!mobile && <span data-sidebar-label>{t(item.label)}</span>}
    </>
  )
  const style = cn(
    'shrink-0 rounded-lg text-base hover:bg-accent focus-visible:ring-2',
    mobile ? 'size-11' : 'h-12 w-full justify-start gap-4 px-3!',
    active ? 'bg-accent font-semibold' : 'font-normal',
  )

  if (item.id === 'create')
    return (
      <CreateMenu mobile={mobile}>
        <Button variant="ghost" aria-label={t(item.label)} className={style}>
          {content}
        </Button>
      </CreateMenu>
    )
  return (
    <Button asChild variant="ghost" className={style}>
      <Link href={href} aria-label={t(item.label)} aria-current={active ? 'page' : undefined}>
        {content}
      </Link>
    </Button>
  )
}
