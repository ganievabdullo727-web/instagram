'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Ellipsis, LogOut, Trash2, Users } from 'lucide-react'
import type { Conversation, DeleteFor } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogDelete from './DialogDelete'
import { deleteConversation } from './direct.api'
import { removeMember } from './groups.api'

interface ChatMenuProps {
  chat: Conversation
  userId: string
  onOpenGroup: () => void
}

// Менюи чат: нест кардан, барои гурӯҳ боз аъзоён ва баромадан.
export default function ChatMenu({ chat, userId, onOpenGroup }: ChatMenuProps) {
  const { t } = useText()
  const router = useRouter()
  const [dialog, setDialog] = useState<'delete' | 'leave' | null>(null)
  const isGroup = chat.title !== null

  const handleConfirm = async (target: DeleteFor) => {
    const code =
      dialog === 'leave'
        ? await removeMember(chat.id, userId)
        : await deleteConversation(chat.id, target)
    if (code) return code
    router.push('/direct')
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" aria-label={t('Меню чата')} className="size-11">
            <Ellipsis className="size-6" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          {isGroup && (
            <>
              <DropdownMenuItem className="min-h-11" onSelect={onOpenGroup}>
                <Users /> {t('Участники')}
              </DropdownMenuItem>
              <DropdownMenuItem className="min-h-11" onSelect={() => setDialog('leave')}>
                <LogOut /> {t('Выйти из группы')}
              </DropdownMenuItem>
            </>
          )}
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11"
            onSelect={() => setDialog('delete')}
          >
            <Trash2 /> {t('Удалить чат')}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      {dialog === 'delete' && (
        <DialogDelete
          title="Удалить чат?"
          text="Переписку нельзя будет вернуть."
          canDeleteForAll={!isGroup || chat.isAdmin}
          onConfirm={handleConfirm}
          onClose={() => setDialog(null)}
        />
      )}
      {dialog === 'leave' && (
        <DialogDelete
          title="Выйти из группы?"
          text="Вернуться можно, только если вас снова добавят."
          confirmLabel="Выйти"
          canDeleteForAll={false}
          onConfirm={handleConfirm}
          onClose={() => setDialog(null)}
        />
      )}
    </>
  )
}
