'use client'

import { Smile } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import { messageEmojis } from './emoji'

interface EmojiMenuProps {
  onSelect: (emoji: string) => void
}

export default function EmojiMenu({ onSelect }: EmojiMenuProps) {
  const { t } = useText()
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('Эмодзи')}
          className="size-11 md:size-9"
        >
          <Smile className="size-6" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="grid w-auto grid-cols-6">
        {messageEmojis.map((el) => (
          <DropdownMenuItem
            key={el}
            aria-label={t('Вставить {emoji}', { emoji: el })}
            className="size-11 justify-center text-2xl md:size-9"
            onSelect={() => onSelect(el)}
          >
            {el}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
