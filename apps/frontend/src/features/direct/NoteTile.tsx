import type { NoteTrack, UserCard } from '@instagram/shared'
import { AudioLines } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { tracks } from './note-music'
import NoteText from './NoteText'

interface NoteTileProps {
  user: UserCard
  text: string
  track?: NoteTrack | null
  // Заметкаи худам набошад, ба ҷояш маслиҳат меистад.
  empty?: boolean
  large?: boolean
  links?: boolean
}

// Заметка дар болои аватар.
export default function NoteTile({
  user,
  text,
  track = null,
  empty = false,
  large = false,
  links = false,
}: NoteTileProps) {
  const { t } = useText()
  const song = tracks.find((el) => el.id === track)
  // Дар тиреза фон ҳамранг аст, барои ҳамин заметкаи калон ранги дигар мегирад.
  const tail = large ? 'bg-secondary' : 'bg-popover'
  return (
    <span className="flex max-w-full flex-col items-center">
      <span
        className={cn(
          'relative z-10 flex flex-col items-center justify-center rounded-2xl text-center font-normal whitespace-normal shadow-md ring-1 ring-foreground/5',
          large
            ? 'min-h-14 max-w-60 min-w-28 gap-1 bg-secondary px-4 py-3 text-base text-secondary-foreground'
            : 'h-11 w-23 bg-popover px-2 text-xs text-popover-foreground',
          empty && 'text-muted-foreground',
        )}
      >
        {/* Мусиқӣ */}
        {song && (
          <span className="flex max-w-full items-center gap-1 font-semibold">
            <AudioLines
              className={cn('shrink-0 animate-pulse text-primary', large ? 'size-4' : 'size-3')}
            />
            <span className="truncate">{t(song.title)}</span>
          </span>
        )}
        {/* Матн */}
        {text && (
          <span
            className={cn(
              'max-w-full wrap-anywhere',
              large && 'leading-5',
              !large && 'leading-4',
              !large && (song ? 'line-clamp-1' : 'line-clamp-2'),
            )}
          >
            <NoteText text={text} links={links} />
          </span>
        )}
        {/* Думчаи заметка */}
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
