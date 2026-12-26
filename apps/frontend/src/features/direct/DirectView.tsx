'use client'

import { useState } from 'react'
import { MessageCircle } from 'lucide-react'
import type { Conversation, ConversationPage, CurrentUser, MessagePage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import Chat from './Chat'
import ConversationsList from './ConversationsList'
import DialogNewChat from './DialogNewChat'

interface DirectViewProps {
  user: CurrentUser
  initialPage: ConversationPage | null
  showNotes?: boolean
  conversation?: Conversation
  initialMessages?: MessagePage | null
}

export default function DirectView({
  user,
  initialPage,
  showNotes = false,
  conversation,
  initialMessages = null,
}: DirectViewProps) {
  const { t } = useText()
  // Новый номер заставляет список и чат перечитать данные после своего действия.
  const [version, setVersion] = useState(0)

  return (
    <div className="flex h-[calc(100dvh-94px-env(safe-area-inset-bottom))] md:h-dvh">
      {/* Список диалогов: на телефоне скрыт, когда чат открыт */}
      <section
        aria-label={t('Диалоги')}
        className={cn(
          'w-full min-w-0 flex-col md:flex md:w-72 md:shrink-0 md:border-r md:bg-muted/20 xl:w-80',
          conversation ? 'hidden' : 'flex',
        )}
      >
        <ConversationsList
          initialPage={initialPage}
          showNotes={showNotes}
          user={user}
          activeId={conversation?.id}
          version={version}
        />
      </section>
      {/* Чат */}
      {conversation && (
        <Chat
          key={conversation.id}
          initialConversation={conversation}
          initialPage={initialMessages}
          userId={user.id}
          version={version}
          setVersion={setVersion}
        />
      )}
      {!conversation && (
        <section
          aria-labelledby="direct-empty-title"
          className="hidden min-w-0 flex-1 flex-col items-center justify-center gap-3 px-4 py-8 text-center md:flex"
        >
          <MessageCircle
            aria-hidden="true"
            className="size-14 rounded-2xl bg-muted p-3.5 text-foreground"
            strokeWidth={1.75}
          />
          <h2 id="direct-empty-title" className="text-xl font-semibold tracking-tight">
            {t('Ваши сообщения')}
          </h2>
          <p className="max-w-56 text-sm text-muted-foreground">
            {t('Отправляйте личные фото и сообщения.')}
          </p>
          <DialogNewChat username={user.username}>
            <Button className="mt-1 min-h-10 rounded-full px-5">{t('Отправить сообщение')}</Button>
          </DialogNewChat>
        </section>
      )}
    </div>
  )
}
