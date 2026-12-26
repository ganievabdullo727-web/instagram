'use client'

import { Check } from 'lucide-react'
import type { Conversation } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'

interface CameraRecipientsProps {
  chats: Conversation[] | null
  selectedIds: string[]
  disabled: boolean
  onChange: (ids: string[]) => void
}

// Кому отправить снимок, сделанный из списка чатов. Можно выбрать нескольких.
export default function CameraRecipients({
  chats,
  selectedIds,
  disabled,
  onChange,
}: CameraRecipientsProps) {
  const { t } = useText()
  const isSelected = (id: string) => selectedIds.find((el) => el === id) !== undefined
  const handleSelect = (id: string) => {
    onChange(isSelected(id) ? selectedIds.filter((el) => el !== id) : [...selectedIds, id])
  }

  return (
    <ul
      aria-label={t('Кому отправить')}
      className="flex shrink-0 gap-1 overflow-x-auto px-2 pt-3 [scrollbar-width:none]"
    >
      {chats?.map((el) => (
        <li key={el.id}>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={isSelected(el.id)}
            disabled={disabled}
            className="h-auto w-20 flex-col gap-1 px-1 py-2 text-xs font-normal text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
            onClick={() => handleSelect(el.id)}
          >
            <span className="relative">
              <Avatar className={cn('size-13', isSelected(el.id) && 'ring-2 ring-primary')}>
                {el.user.avatarId && <AvatarImage src={getMediaUrl(el.user.avatarId)} alt="" />}
                <AvatarFallback>{el.user.username.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              {isSelected(el.id) && (
                <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full bg-primary">
                  <Check className="size-3" />
                </span>
              )}
            </span>
            <span className="w-full truncate">{el.user.fullName || el.user.username}</span>
          </Button>
        </li>
      ))}
      {chats?.length === 0 && (
        <li className="w-full p-3 text-center text-sm">{t('Сначала начните чат с другом.')}</li>
      )}
    </ul>
  )
}
