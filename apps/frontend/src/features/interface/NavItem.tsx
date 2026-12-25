import { X } from 'lucide-react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from '@/components/ui/dialog'
import { Sheet, SheetContent, SheetTitle, SheetTrigger, SheetClose } from '@/components/ui/sheet'
import UnreadBadge from '@/features/notifications/UnreadBadge'
import { cn } from '@/lib/utils'
import { useText } from '@/features/preferences/PreferencesProvider'
import type { accountItems } from './nav-items'

interface NavItemProps {
  item: (typeof accountItems)[number]
  mobile?: boolean
  username?: string
}

const choices = [
  { id: 'post', href: '/create', label: 'Публикация' },
  { id: 'story', href: '/create/story', label: 'История' },
  { id: 'reel', href: '/create/reel', label: 'Reel' },
]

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

  if (item.id === 'create') {
    const trigger = (
      <Button variant="ghost" aria-label={t(item.label)} className={style}>
        {content}
      </Button>
    )
    if (mobile)
      return (
        <Sheet>
          <SheetTrigger asChild>{trigger}</SheetTrigger>
          <SheetContent
            showCloseButton={false}
            aria-describedby={undefined}
            side="bottom"
            className="gap-1 p-5 pb-[calc(20px+env(safe-area-inset-bottom))]"
          >
            <SheetTitle className="pb-3">{t('Создать')}</SheetTitle>
            {choices.map((el) => (
              <SheetClose key={el.id} asChild>
                <Button asChild variant="ghost" className="h-11 justify-start">
                  <Link href={el.href}>{t(el.label)}</Link>
                </Button>
              </SheetClose>
            ))}
            <SheetClose asChild>
              <Button
                aria-label={t('Закрыть')}
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 size-11 md:size-9"
              >
                <X />
              </Button>
            </SheetClose>
          </SheetContent>
        </Sheet>
      )
    return (
      <Dialog>
        <DialogTrigger asChild>{trigger}</DialogTrigger>
        <DialogContent
          showCloseButton={false}
          aria-describedby={undefined}
          className="max-w-sm gap-1 rounded-xl"
        >
          <DialogTitle className="pb-3">{t('Создать')}</DialogTitle>
          {choices.map((el) => (
            <DialogClose key={el.id} asChild>
              <Button asChild variant="ghost" className="h-11 justify-start">
                <Link href={el.href}>{t(el.label)}</Link>
              </Button>
            </DialogClose>
          ))}
          <DialogClose asChild>
            <Button
              aria-label={t('Закрыть')}
              size="icon"
              variant="ghost"
              className="absolute top-2 right-2 size-11 md:size-9"
            >
              <X />
            </Button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    )
  }
  return (
    <Button asChild variant="ghost" className={style}>
      <Link href={href} aria-label={t(item.label)} aria-current={active ? 'page' : undefined}>
        {content}
      </Link>
    </Button>
  )
}
