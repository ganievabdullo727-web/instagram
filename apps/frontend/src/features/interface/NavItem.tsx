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
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { cn } from '@/lib/utils'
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
  const pathname = usePathname()
  const href = item.id === 'profile' && username ? '/profile/' + username : item.href
  const active = pathname === href || (href !== '/' && pathname.startsWith(href + '/'))
  const content = (
    <>
      <item.icon
        className={cn('size-6!', active && 'fill-current')}
        strokeWidth={active ? 2.5 : 2}
      />
      {!mobile && <span className="hidden min-[1264px]:inline">{item.label}</span>}
    </>
  )
  const style = cn(
    'shrink-0 rounded-lg text-base hover:bg-accent focus-visible:ring-2',
    mobile ? 'size-11' : 'h-12 w-full justify-start gap-4 px-3!',
    active ? 'font-bold' : 'font-normal',
  )

  if (item.id === 'create') {
    const trigger = (
      <Button variant="ghost" aria-label={item.label} className={style}>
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
            <SheetTitle className="pb-3">Создать</SheetTitle>
            {choices.map((el) => (
              <SheetClose key={el.id} asChild>
                <Button asChild variant="ghost" className="h-11 justify-start">
                  <Link href={el.href}>{el.label}</Link>
                </Button>
              </SheetClose>
            ))}
            <SheetClose asChild>
              <Button
                aria-label="Закрыть"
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
          <DialogTitle className="pb-3">Создать</DialogTitle>
          {choices.map((el) => (
            <DialogClose key={el.id} asChild>
              <Button asChild variant="ghost" className="h-11 justify-start">
                <Link href={el.href}>{el.label}</Link>
              </Button>
            </DialogClose>
          ))}
          <DialogClose asChild>
            <Button
              aria-label="Закрыть"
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
  const link = (
    <Button asChild variant="ghost" className={style}>
      <Link href={href} aria-label={item.label} aria-current={active ? 'page' : undefined}>
        {content}
      </Link>
    </Button>
  )
  if (mobile) return link
  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" className="min-[1264px]:hidden">
        {item.label}
      </TooltipContent>
    </Tooltip>
  )
}
