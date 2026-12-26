'use client'

import { Ellipsis } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import PostMenuStatus, { type PostMenuViewProps } from './PostMenuItems'

export default function PostMenuMobile({
  actions,
  open,
  saving,
  error,
  onOpenChange,
}: PostMenuViewProps) {
  const { t } = useText()
  return (
    <DropdownMenu open={open} onOpenChange={onOpenChange}>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 md:hidden"
          aria-label={t('Меню публикации')}
          disabled={saving}
        >
          <Ellipsis className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-w-[calc(100vw-24px)] rounded-2xl p-1">
        {actions.map((el) => (
          <DropdownMenuItem
            key={el.id}
            variant={el.id === 'delete' ? 'destructive' : 'default'}
            className="min-h-12 cursor-pointer px-3 text-sm"
            disabled={saving}
            onSelect={(event) => {
              // Меню худаш пӯшида намешавад: аввал ҷавоби серверро мебинем.
              event.preventDefault()
              el.onSelect()
            }}
          >
            {t(el.label)}
          </DropdownMenuItem>
        ))}
        <PostMenuStatus saving={saving} error={error} />
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
