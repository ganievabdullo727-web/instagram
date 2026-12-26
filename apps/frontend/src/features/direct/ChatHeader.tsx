'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, Phone, Users, Video } from 'lucide-react'
import type { Conversation } from '@instagram/shared'
import { AvatarBadge } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import ChatMenu from './ChatMenu'
import DialogGroup from './DialogGroup'
import { useCallZustand } from './useCallZustand'

interface ChatHeaderProps {
  chat: Conversation
  userId: string
  onChange: () => void
}

// Болои чат: одам ё гурӯҳ, занг ва меню.
export default function ChatHeader({ chat, userId, onChange }: ChatHeaderProps) {
  const { t } = useText()
  const startCall = useCallZustand((state) => state.startCall)
  const [open, setOpen] = useState(false)
  const { id, user } = chat
  const isGroup = chat.title !== null
  const nameClass = 'flex min-h-11 min-w-0 items-center gap-3 rounded-lg text-left'

  const name = (
    <span className="min-w-0">
      <h1 aria-label={t('Чат {name}', { name: user.username })} className="truncate font-semibold">
        {user.fullName || user.username}
      </h1>
      <span className="block truncate text-xs text-muted-foreground">
        {isGroup && t('Участников: {count}', { count: chat.members.length })}
        {!isGroup && user.username}
        {chat.online && ' · ' + t('В сети')}
      </span>
    </span>
  )

  return (
    <header className="flex h-15 shrink-0 items-center gap-1 border-b px-1 md:h-16 md:px-4">
      <Button variant="ghost" size="icon" className="size-11 md:hidden" asChild>
        <Link href="/direct" aria-label={t('К диалогам')}>
          <ArrowLeft className="size-6" />
        </Link>
      </Button>
      {isGroup && (
        <button type="button" className={nameClass} onClick={() => setOpen(true)}>
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary md:size-11">
            <Users aria-hidden="true" className="size-5" />
          </span>
          {name}
        </button>
      )}
      {!isGroup && (
        <Link href={'/profile/' + user.username} className={nameClass}>
          <span className="relative">
            <UserAvatar user={user} className="size-10 md:size-11" />
            {chat.online && <AvatarBadge className="size-3" />}
          </span>
          {name}
        </Link>
      )}
      <span className="ml-auto flex shrink-0">
        {chat.canSend && !isGroup && (
          <>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Аудиозвонок')}
              className="size-11"
              onClick={() => startCall(id, user, false)}
            >
              <Phone className="size-6" />
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              aria-label={t('Видеозвонок')}
              className="size-11"
              onClick={() => startCall(id, user, true)}
            >
              <Video className="size-6" />
            </Button>
          </>
        )}
        <ChatMenu chat={chat} userId={userId} onOpenGroup={() => setOpen(true)} />
      </span>
      {open && (
        <DialogGroup
          chat={chat}
          userId={userId}
          onChange={onChange}
          onClose={() => setOpen(false)}
        />
      )}
    </header>
  )
}
