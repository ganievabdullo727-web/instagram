import Link from 'next/link'
import { Play } from 'lucide-react'
import UserAvatar from '@/features/interface/UserAvatar'
import { getMediaUrl } from '@/features/media/media.api'
import type { SharedItem } from './SharedContent'

interface SharedCardProps {
  item: SharedItem
  label: string
}

// Корт дар чат: автор, сурат ва матн. Пахш кунӣ — саҳифааш мекушояд.
export default function SharedCard({ item, label }: SharedCardProps) {
  const { author, mediaId, mediaKind, caption, href } = item
  return (
    <Link
      href={href}
      aria-label={label}
      className="block w-60 max-w-full overflow-hidden rounded-2xl border bg-secondary text-secondary-foreground"
    >
      <span className="flex items-center gap-2 p-3">
        <UserAvatar user={author} className="size-8" />
        <span className="min-w-0 truncate font-semibold">{author.username}</span>
      </span>
      {mediaId && mediaKind === 'IMAGE' && (
        <picture>
          <img
            src={getMediaUrl(mediaId)}
            alt=""
            className="aspect-square w-full bg-muted object-cover"
          />
        </picture>
      )}
      {mediaId && mediaKind === 'VIDEO' && (
        <span className="relative block">
          <video
            src={getMediaUrl(mediaId)}
            aria-hidden
            muted
            playsInline
            preload="metadata"
            className="aspect-square w-full bg-muted object-cover"
          />
          <Play
            aria-hidden="true"
            className="absolute inset-0 m-auto size-10 fill-white text-white drop-shadow"
          />
        </span>
      )}
      {caption && <span className="block truncate p-3 text-sm">{caption}</span>}
    </Link>
  )
}
