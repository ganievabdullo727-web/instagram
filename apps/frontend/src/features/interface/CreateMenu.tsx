'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { useText } from '@/features/preferences/PreferencesProvider'

const choices = [
  { id: 'post', href: '/create', label: 'Публикация' },
  { id: 'story', href: '/create/story', label: 'История' },
  { id: 'reel', href: '/create/reel', label: 'Reel' },
  { id: 'live', href: '/live', label: 'Прямой эфир' },
]

interface CreateMenuProps {
  mobile: boolean
  children: ReactNode
}

// Чӣ месозем? Дар телефон аз поён мебарояд, дар компютер равзана.
export default function CreateMenu({ mobile, children }: CreateMenuProps) {
  const { t } = useText()
  // Ҳар ду хел дар дохил як рӯйхат доранд.
  const Close = mobile ? SheetClose : DialogClose
  const content = (
    <>
      {choices.map((el) => (
        <Close key={el.id} asChild>
          <Button asChild variant="ghost" className="h-11 justify-start">
            <Link href={el.href}>{t(el.label)}</Link>
          </Button>
        </Close>
      ))}
      <Close asChild>
        <Button
          aria-label={t('Закрыть')}
          size="icon"
          variant="ghost"
          className="absolute top-2 right-2 size-11 md:size-9"
        >
          <X />
        </Button>
      </Close>
    </>
  )

  if (mobile)
    return (
      <Sheet>
        <SheetTrigger asChild>{children}</SheetTrigger>
        <SheetContent
          showCloseButton={false}
          aria-describedby={undefined}
          side="bottom"
          className="gap-1 p-5 pb-[calc(20px+env(safe-area-inset-bottom))]"
        >
          <SheetTitle className="pb-3">{t('Создать')}</SheetTitle>
          {content}
        </SheetContent>
      </Sheet>
    )
  return (
    <Dialog>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="max-w-sm gap-1 rounded-xl"
      >
        <DialogTitle className="pb-3">{t('Создать')}</DialogTitle>
        {content}
      </DialogContent>
    </Dialog>
  )
}
