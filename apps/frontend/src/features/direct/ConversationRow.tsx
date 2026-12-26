'use client'

import Link from 'next/link'
import { Users } from 'lucide-react'
import type { Conversation } from '@instagram/shared'
import { AvatarBadge } from '@/components/ui/avatar'
import UserAvatar from '@/features/interface/UserAvatar'
import { getTimeAgo } from '@/features/notifications/time'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { getPreview } from './preview'

interface ConversationRowProps {
  chat: Conversation
  userId: string
  active: boolean
  // null — вақти браузер ҳанӯз маълум нест.
  now: number | null
}

export default function ConversationRow({ chat, userId, active, now }: ConversationRowProps) {
  const { t } = useText()
  const { user, lastMessage, unreadCount } = chat
  let preview = ''
  if (lastMessage) {
    preview = getPreview(lastMessage, t)
    if (lastMessage.senderId === userId) preview = t('Вы: {text}', { text: preview })
  }

  return (
    <Link
      href={'/direct/' + chat.id}
      aria-current={active ? 'page' : undefined}
      className={cn(
        'flex items-center gap-3 rounded-xl px-2 py-2 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset',
        active && 'bg-accent',
      )}
    >
      {chat.title !== null && (
        <span className="grid size-14 shrink-0 place-items-center rounded-full bg-secondary">
          <Users aria-hidden="true" className="size-6" />
        </span>
      )}
      {chat.title === null && (
        <span className="relative">
          <UserAvatar user={user} className="size-14" />
          {chat.online && <AvatarBadge role="img" aria-label={t('В сети')} className="size-3.5" />}
        </span>
      )}
      <span className={cn('min-w-0 flex-1 text-[15px]', unreadCount > 0 && 'font-semibold')}>
        <span className="block truncate">{user.fullName || user.username}</span>
        {lastMessage && (
          <span className={cn('flex gap-1 text-sm', unreadCount === 0 && 'text-muted-foreground')}>
            <span className="truncate">{preview}</span>
            {now !== null && (
              <span className="shrink-0 font-normal text-muted-foreground">
                · {getTimeAgo(lastMessage.createdAt, now, t)}
              </span>
            )}
          </span>
        )}
      </span>
      {unreadCount > 0 && (
        <span
          role="img"
          aria-label={t('Непрочитанных сообщений: {count}', { count: unreadCount })}
          className="mr-1 size-2 shrink-0 rounded-full bg-primary"
        />
      )}
    </Link>
  )
}
