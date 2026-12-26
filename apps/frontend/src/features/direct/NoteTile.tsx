import type { UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getMediaUrl } from '@/features/media/media.api'
import { cn } from '@/lib/utils'

interface NoteTileProps {
  user: UserCard
  text: string
  // Подсказка вместо текста, когда своей заметки ещё нет.
  empty?: boolean
  large?: boolean
}

// Облако с заметкой над аватаром, как на снимке списка чатов.
export default function NoteTile({ user, text, empty = false, large = false }: NoteTileProps) {
  // В окне фон такой же, как у облака, поэтому крупное облако берёт другой цвет темы.
  const tail = large ? 'bg-secondary' : 'bg-popover'
  return (
    <span className="flex flex-col items-center">
      <span
        className={cn(
          'relative z-10 flex items-center justify-center rounded-2xl text-center font-normal whitespace-normal shadow-md ring-1 ring-foreground/5',
          large
            ? 'min-h-14 max-w-56 min-w-28 bg-secondary px-4 py-3 text-base text-secondary-foreground'
            : 'h-11 w-23 bg-popover px-2 text-xs text-popover-foreground',
          empty && 'text-muted-foreground',
        )}
      >
        <span className={cn('leading-4 wrap-anywhere', large ? 'leading-5' : 'line-clamp-2')}>
          {text}
        </span>
        {/* Хвостик облака */}
        <span className={cn('absolute -bottom-1.5 left-5 size-3 rounded-full shadow-sm', tail)} />
        <span className={cn('absolute -bottom-3 left-7 size-1.5 rounded-full shadow-sm', tail)} />
      </span>
      <Avatar className={cn('-mt-1', large ? 'size-28' : 'size-18')}>
        {user.avatarId && <AvatarImage src={getMediaUrl(user.avatarId)} alt="" />}
        <AvatarFallback className={large ? 'text-4xl' : 'text-xl'}>
          {user.username.slice(0, 1).toUpperCase()}
        </AvatarFallback>
      </Avatar>
    </span>
  )
}
