'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'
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
  conversation?: Conversation
  initialMessages?: MessagePage | null
}

export default function DirectView({
  user,
  initialPage,
  conversation,
  initialMessages = null,
}: DirectViewProps) {
  const { t } = useText()
  // Новый номер заставляет список и чат перечитать данные после своего действия.
  const [version, setVersion] = useState(0)

  // 79rem — это 1264 px. В пикселях правило проигрывает md, и меню закрывает список.
  return (
    <div className="flex h-[calc(100dvh-94px-env(safe-area-inset-bottom))] md:fixed md:inset-y-0 md:right-0 md:left-18 md:h-auto min-[79rem]:left-61">
      {/* Список диалогов: на телефоне скрыт, когда чат открыт */}
      <section
        aria-label={t('Диалоги')}
        className={cn(
          'w-full min-w-0 flex-col md:flex md:w-80 md:shrink-0 md:border-r min-[79rem]:w-[397px]',
          conversation ? 'hidden' : 'flex',
        )}
      >
        <ConversationsList
          initialPage={initialPage}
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
        <div className="hidden flex-1 flex-col items-center justify-center gap-2 p-6 text-center md:flex">
          <Send className="mb-2 size-24 rounded-full border-2 border-foreground p-6" />
          <p className="text-xl font-semibold">{t('Ваши сообщения')}</p>
          <p className="pb-2 text-muted-foreground">{t('Отправляйте личные фото и сообщения.')}</p>
          <DialogNewChat username={user.username}>
            <Button className="font-semibold">{t('Отправить сообщение')}</Button>
          </DialogNewChat>
        </div>
      )}
    </div>
  )
}
