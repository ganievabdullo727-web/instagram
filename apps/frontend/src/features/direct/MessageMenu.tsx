'use client'

import { Ellipsis, Forward, Reply, Trash2 } from 'lucide-react'
import type { Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { reactionEmojis } from './emoji'

interface MessageMenuProps {
  message: Message
  isMine: boolean
  canSend: boolean
  myEmoji?: string
  onReaction: (emoji: string) => void
  onReply: () => void
  onForward: () => void
  onDelete: () => void
}

// «…» назди паём: реакция, ҷавоб, фиристодан, нест кардан.
export default function MessageMenu({
  message,
  isMine,
  canSend,
  myEmoji,
  onReaction,
  onReply,
  onForward,
  onDelete,
}: MessageMenuProps) {
  const { t } = useText()
  const itemClass = 'min-h-11 md:min-h-9'
  // Снимки якдафъаина ва капсулаи пӯшидаро ба дигарон намефиристем.
  const canForward = !message.snapshot && !message.openAt

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          aria-label={t('Действия с сообщением')}
          className="size-11 self-center text-muted-foreground focus-visible:opacity-100 data-[state=open]:opacity-100 md:size-9 md:opacity-0 md:group-hover:opacity-100"
        >
          <Ellipsis />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align={isMine ? 'end' : 'start'} className="w-auto">
        <DropdownMenuGroup className="flex">
          {reactionEmojis
            .filter((el) => canSend || el === myEmoji)
            .map((el) => (
              <DropdownMenuItem
                key={el}
                aria-label={t(el === myEmoji ? 'Убрать реакцию {emoji}' : 'Реакция {emoji}', {
                  emoji: el,
                })}
                className={cn(
                  'size-11 justify-center text-2xl md:size-9',
                  el === myEmoji && 'bg-accent',
                )}
                onSelect={() => onReaction(el)}
              >
                {el}
              </DropdownMenuItem>
            ))}
        </DropdownMenuGroup>
        {canSend && (
          <DropdownMenuItem className={itemClass} onSelect={onReply}>
            <Reply /> {t('Ответить')}
          </DropdownMenuItem>
        )}
        {canForward && (
          <DropdownMenuItem className={itemClass} onSelect={onForward}>
            <Forward /> {t('Переслать')}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem variant="destructive" className={itemClass} onSelect={onDelete}>
          <Trash2 /> {t('Удалить')}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
