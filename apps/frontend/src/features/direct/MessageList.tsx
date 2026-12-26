'use client'

import { Fragment } from 'react'
import type { Conversation, Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getTime, needsTime } from './chat-time'
import MessageRow from './MessageRow'

interface MessageListProps {
  chat: Conversation
  // Паёми нав дар аввал.
  items: Message[]
  userId: string
  error: string
  ready: boolean
  typingId: string
  hasMore: boolean
  loadingMore: boolean
  onLoadMore: () => void
  onChange: () => void
  onReply: (message: Message) => void
  onForward: (message: Message) => void
}

export default function MessageList({
  chat,
  items,
  userId,
  error,
  ready,
  typingId,
  hasMore,
  loadingMore,
  onLoadMore,
  onChange,
  onReply,
  onForward,
}: MessageListProps) {
  const { language, t } = useText()
  const messages = [...items].reverse()
  const seenId = items.find((el) => el.senderId === userId && el.readAt)?.id
  const typing = chat.members.find((el) => el.id === typingId) ?? chat.user

  return (
    <div className="flex flex-col gap-1 p-4">
      {hasMore && (
        <Button
          type="button"
          variant="ghost"
          className="min-h-11 self-center"
          disabled={loadingMore}
          onClick={onLoadMore}
        >
          {t('Показать ещё')}
        </Button>
      )}
      {messages.map((el, index) => {
        const previous = messages[index - 1]
        return (
          <Fragment key={el.id}>
            {ready && needsTime(el, previous) && (
              <time
                dateTime={el.createdAt}
                className="py-3 text-center text-xs text-muted-foreground"
              >
                {getTime(el.createdAt, language)}
              </time>
            )}
            <MessageRow
              message={el}
              chat={chat}
              isFirst={previous?.senderId !== el.senderId}
              isLast={messages[index + 1]?.senderId !== el.senderId}
              userId={userId}
              onChange={onChange}
              onReply={() => onReply(el)}
              onForward={() => onForward(el)}
            />
            {el.id === seenId && (
              <p className="self-end text-xs text-muted-foreground">{t('Просмотрено')}</p>
            )}
          </Fragment>
        )
      })}
      {items.length === 0 && !error && (
        <p role="status" className="py-10 text-center text-muted-foreground">
          {t('Напишите первое сообщение.')}
        </p>
      )}
      {error && (
        <div className="flex flex-col items-center">
          <p role="alert" className="p-3 text-destructive">
            {t(error)}
          </p>
          <Button type="button" variant="ghost" className="min-h-11" onClick={onChange}>
            {t('Повторить')}
          </Button>
        </div>
      )}
      {typingId && (
        <p role="status" className="text-sm text-muted-foreground">
          {t('{name} печатает…', { name: typing.username })}
        </p>
      )}
    </div>
  )
}
