'use client'

import { useState } from 'react'
import { Ellipsis, Flag } from 'lucide-react'
import type { ReportType } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import DialogReport from './DialogReport'

interface ReportMenuProps {
  type: ReportType
  id: string
  className?: string
  // Story ҳангоми кушода будани меню меистад.
  onPause?: (open: boolean) => void
}

// Менюи «…» дар чизи одами дигар.
export default function ReportMenu({ type, id, className, onPause }: ReportMenuProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)

  const handleOpen = (value: boolean) => {
    setOpen(value)
    onPause?.(value)
  }

  return (
    <>
      <DropdownMenu onOpenChange={onPause}>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            aria-label={t('Другие действия')}
            className={cn('size-11 shrink-0 md:size-9', className)}
          >
            <Ellipsis className="size-5" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11"
            onSelect={() => setTimeout(() => handleOpen(true))}
          >
            <Flag /> {t('Пожаловаться')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {open && <DialogReport type={type} id={id} onClose={() => handleOpen(false)} />}
    </>
  )
}
