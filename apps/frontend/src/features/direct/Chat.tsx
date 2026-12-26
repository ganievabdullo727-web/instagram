'use client'

import { useRef, useState } from 'react'
import type { Conversation, Message, MessagePage } from '@instagram/shared'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogShare from '@/features/share/DialogShare'
import ChatHeader from './ChatHeader'
import MessageForm from './MessageForm'
import MessageList from './MessageList'
import { useChat } from './useChat'

interface ChatProps {
  initialConversation: Conversation
  initialPage: MessagePage | null
  userId: string
  version: number
  setVersion: (update: (prev: number) => number) => void
}

export default function Chat({
  initialConversation,
  initialPage,
  userId,
  version,
  setVersion,
}: ChatProps) {
  const { t } = useText()
  const state = useChat({ initialConversation, initialPage, userId, version, setVersion })
  const { chat } = state
  // Ба кадом паём ҷавоб менависам ва кадомашро мефиристам.
  const [replyTo, setReplyTo] = useState<Message | null>(null)
  const [forwardId, setForwardId] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  const handleSend = (message: Message) => {
    setReplyTo(null)
    state.addMessage(message)
    listRef.current?.scrollTo({ top: 0 })
  }

  return (
    <section aria-label={t('Чат')} className="flex min-w-0 flex-1 flex-col">
      <ChatHeader chat={chat} userId={userId} onChange={state.reload} />
      {/* Рӯйхати баръакс: паёми охирин ҳамеша дар поён меистад */}
      <div
        ref={listRef}
        className="flex min-h-0 flex-1 flex-col-reverse overflow-y-auto"
        onScroll={(event) => state.setAtBottom(event.currentTarget.scrollTop > -40)}
      >
        <MessageList
          chat={chat}
          items={state.items}
          userId={userId}
          error={state.error}
          ready={state.ready}
          typingId={state.typingId}
          hasMore={state.hasMore}
          loadingMore={state.loadingMore}
          onLoadMore={state.loadMore}
          onChange={state.reload}
          onReply={setReplyTo}
          onForward={(message) => setForwardId(message.id)}
        />
      </div>
      {/* Навиштан ё сабаби манъ */}
      {chat.canSend && (
        <MessageForm
          partnerName={chat.user.username}
          conversationId={chat.id}
          replyTo={replyTo}
          onCancelReply={() => setReplyTo(null)}
          onSend={handleSend}
          onBlock={state.block}
        />
      )}
      {!chat.canSend && (
        <p
          role="status"
          className="shrink-0 border-t p-4 text-center text-sm text-muted-foreground"
        >
          {t('Вы не можете отправлять сообщения в этом чате.')}
        </p>
      )}
      {forwardId && (
        <DialogShare
          content={{ messageId: forwardId }}
          userId={userId}
          onClose={() => setForwardId('')}
        />
      )}
    </section>
  )
}
