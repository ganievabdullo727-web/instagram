'use client'

import { Ellipsis } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import PostMenuStatus, { type PostMenuViewProps } from './PostMenuItems'

const itemClass = 'h-12 rounded-none border-0 text-sm font-normal focus-visible:ring-inset'

export default function PostMenuDesktop({
  actions,
  open,
  saving,
  error,
  onOpenChange,
}: PostMenuViewProps) {
  const { t } = useText()
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="hidden md:inline-flex md:size-9"
          aria-label={t('Меню публикации')}
          disabled={saving}
        >
          <Ellipsis className="size-6" />
        </Button>
      </DialogTrigger>
      <DialogContent
        showCloseButton={false}
        className="gap-0 overflow-hidden rounded-2xl p-0 sm:max-w-[420px]"
      >
        <DialogTitle className="sr-only">{t('Меню публикации')}</DialogTitle>
        <DialogDescription className="sr-only">{t('Действия автора')}</DialogDescription>
        <div className="flex flex-col">
          {actions.map((el) => (
            <Button
              key={el.id}
              type="button"
              variant="ghost"
              className={cn(
                itemClass,
                'border-b border-border',
                el.id === 'delete' && 'font-semibold text-destructive',
              )}
              disabled={saving}
              onClick={el.onSelect}
            >
              {t(el.label)}
            </Button>
          ))}
          <PostMenuStatus saving={saving} error={error} />
          <DialogClose asChild>
            <Button type="button" variant="ghost" disabled={saving} className={itemClass}>
              {t('Отмена')}
            </Button>
          </DialogClose>
        </div>
      </DialogContent>
    </Dialog>
  )
}
