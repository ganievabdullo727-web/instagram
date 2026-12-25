import Link from 'next/link'
import type { Notification } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { getTimeAgo } from './time'

const texts = {
  POST_LIKE: 'поставил(-а) «Нравится» вашей публикации.',
  COMMENT_LIKE: 'поставил(-а) «Нравится» вашему комментарию.',
  STORY_LIKE: 'поставил(-а) «Нравится» вашей истории.',
  REEL_LIKE: 'поставил(-а) «Нравится» вашему видео Reels.',
  COMMENT: 'прокомментировал(-а) вашу публикацию.',
  REPLY: 'ответил(-а) на ваш комментарий.',
  FOLLOW: 'подписался(-ась) на ваши обновления.',
  FOLLOW_REQUEST: 'хочет подписаться на вас.',
  REQUEST_ACCEPTED: 'принял(-а) ваш запрос на подписку.',
}

// Куда ведёт запись. Недоступный объект открывает профиль того, кто совершил действие.
function getHref(item: Notification, username: string) {
  if (item.kind === 'FOLLOW_REQUEST') return '/follow-requests'
  if (item.postId) return '/p/' + item.postId
  if (item.reelId) return '/reels/' + item.reelId
  if (item.storyId) return '/stories/' + username
  return '/profile/' + item.actor.username
}

interface NotificationRowProps {
  item: Notification
  username: string
  now: number
  saving: boolean
  onRead: () => void
}

export default function NotificationRow({
  item,
  username,
  now,
  saving,
  onRead,
}: NotificationRowProps) {
  const { t } = useText()
  const { actor, media } = item
  return (
    <article className="flex items-center gap-2 px-4 py-2 md:px-0">
      <Link
        href={getHref(item, username)}
        className="flex min-h-11 min-w-0 flex-1 items-center gap-3 rounded-lg"
        onClick={() => {
          if (!item.read) onRead()
        }}
      >
        {/* Кто */}
        <Avatar className="size-11">
          {actor.avatarId && <AvatarImage src={getMediaUrl(actor.avatarId)} alt="" />}
          <AvatarFallback>{actor.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        {/* Что сделал */}
        <p className={cn('min-w-0 flex-1 wrap-anywhere', !item.read && 'font-medium')}>
          <span className="font-semibold">{actor.username}</span> {t(texts[item.kind])}{' '}
          <time dateTime={item.createdAt} className="font-normal text-muted-foreground">
            {getTimeAgo(item.createdAt, now, t)}
          </time>
        </p>
        {/* Файл публикации */}
        {media?.kind === 'IMAGE' && (
          <picture className="shrink-0">
            <img
              src={getMediaUrl(media.mediaId)}
              alt=""
              className="size-11 rounded-lg bg-muted object-cover"
            />
          </picture>
        )}
        {media?.kind === 'VIDEO' && (
          <video
            src={getMediaUrl(media.mediaId)}
            aria-hidden
            muted
            playsInline
            preload="metadata"
            className="size-11 shrink-0 rounded-lg bg-muted object-cover"
          />
        )}
      </Link>
      {/* Прочтение */}
      {!item.read && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          aria-label={t('Отметить прочитанным')}
          disabled={saving}
          onClick={onRead}
        >
          <span className="size-2 rounded-full bg-primary" />
        </Button>
      )}
    </article>
  )
}
