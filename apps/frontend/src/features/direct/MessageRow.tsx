'use client'

import { useState } from 'react'
import type { Conversation, DeleteFor, Message } from '@instagram/shared'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import DialogDelete from './DialogDelete'
import { deleteMessage, removeReaction, setReaction } from './direct.api'
import MessageBody from './MessageBody'
import MessageMenu from './MessageMenu'

interface MessageRowProps {
  message: Message
  chat: Conversation
  // Паёми аввал ва охири пайдарпайи як одам.
  isFirst: boolean
  isLast: boolean
  userId: string
  onChange: () => void
  onReply: () => void
  onForward: () => void
}

export default function MessageRow({
  message,
  chat,
  isFirst,
  isLast,
  userId,
  onChange,
  onReply,
  onForward,
}: MessageRowProps) {
  const { t } = useText()
  const [deleting, setDeleting] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const isMine = message.senderId === userId
  const sender = chat.members.find((el) => el.id === message.senderId) ?? chat.user
  const myEmoji = message.reactions.find((el) => el.userId === userId)?.emoji

  const handleReaction = async (emoji: string) => {
    if (saving) return
    setSaving(true)
    setError('')
    const code =
      emoji === myEmoji
        ? await removeReaction(message.id)
        : await setReaction(message.id, { emoji })
    setSaving(false)
    if (code) return setError(errorMessages[code])
    onChange()
  }

  const handleDelete = async (target: DeleteFor) => {
    const code = await deleteMessage(message.id, target)
    if (code) return code
    onChange()
  }

  return (
    <article
      aria-label={
        isMine ? t('Ваше сообщение') : t('Сообщение от {name}', { name: sender.username })
      }
      className={cn('group flex items-end gap-2', isMine && 'flex-row-reverse', isLast && 'pb-2')}
    >
      {!isMine && <UserAvatar user={sender} className={cn('size-7', !isLast && 'invisible')} />}
      <div
        className={cn('flex max-w-[75%] min-w-0 flex-col', isMine ? 'items-end' : 'items-start')}
      >
        {/* Дар гурӯҳ менависем, ки ин паёми кист */}
        {chat.title !== null && !isMine && isFirst && (
          <p className="px-3 pb-0.5 text-xs text-muted-foreground">{sender.username}</p>
        )}
        <MessageBody message={message} isMine={isMine} userId={userId} onChange={onChange} />
        {message.reactions.length > 0 && (
          <p
            aria-label={t('Реакции: {emoji}', {
              emoji: message.reactions.map((el) => el.emoji).join(' '),
            })}
            className="z-10 -mt-1.5 rounded-full border-2 border-background bg-secondary px-1.5 text-sm"
          >
            {message.reactions.map((el) => (
              <span key={el.userId}>{el.emoji}</span>
            ))}
          </p>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
        )}
      </div>
      <MessageMenu
        message={message}
        isMine={isMine}
        canSend={chat.canSend}
        myEmoji={myEmoji}
        onReaction={handleReaction}
        onReply={onReply}
        onForward={onForward}
        onDelete={() => setDeleting(true)}
      />
      {deleting && (
        <DialogDelete
          title="Удалить сообщение?"
          text={
            isMine
              ? 'Можно убрать его только у себя или у всех в чате.'
              : 'Оно исчезнет только у вас.'
          }
          canDeleteForAll={isMine}
          onConfirm={handleDelete}
          onClose={() => setDeleting(false)}
        />
      )}
    </article>
  )
}
