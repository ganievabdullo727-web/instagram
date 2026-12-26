'use client'

import { useEffect, useState } from 'react'
import { Infinity as Keep, RotateCcw, Send } from 'lucide-react'
import type { Conversation, Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { uploadMedia } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import CameraRecipients from './CameraRecipients'
import { getConversationsPage, sendMessage } from './direct.api'

interface CameraSendProps {
  chat?: { id: string }
  saving: boolean
  // Снимоки тайёр бо эффект ва матн.
  getPhoto: () => Promise<Blob | null>
  onSaving: (saving: boolean) => void
  onSend: (message: Message) => void
  onError: (message: string) => void
  onRetake: () => void
  onClose: () => void
}

// Поён баъди снимок: ба кӣ, як бор ё ҳамеша, фиристодан.
export default function CameraSend(props: CameraSendProps) {
  const { chat, saving, getPhoto, onSaving, onSend, onError, onRetake, onClose } = props
  const { t } = useText()
  const [chats, setChats] = useState<Conversation[] | null>(null)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [once, setOnce] = useState(true)
  const recipientIds = chat ? [chat.id] : selectedIds

  useEffect(() => {
    if (chat) return
    let active = true
    const load = async () => {
      const page = await getConversationsPage()
      if (active) setChats(page?.items.filter((el) => el.canSend) ?? [])
    }
    void load()
    return () => {
      active = false
    }
  }, [chat])

  // Ба ҳар чат файли худаш лозим: он баъди кушодан нест мешавад.
  const handleSend = async () => {
    if (saving) return
    onSaving(true)
    onError('')
    const photo = await getPhoto()
    for (const id of recipientIds) {
      const media = photo ? await uploadMedia(photo, 'MESSAGE') : 'FILE_TYPE'
      const result =
        typeof media === 'string'
          ? media
          : await sendMessage(id, { mediaId: media.mediaId, snapshot: once })
      if (typeof result === 'string') {
        onSaving(false)
        return onError(errorMessages[result])
      }
      onSend(result)
      setSelectedIds((prev) => prev.filter((el) => el !== id))
    }
    onSaving(false)
    onClose()
  }

  return (
    <>
      {!chat && (
        <CameraRecipients
          chats={chats}
          selectedIds={selectedIds}
          disabled={saving}
          onChange={setSelectedIds}
        />
      )}
      <footer className="flex min-h-18 shrink-0 items-center justify-between gap-2 px-3 pb-[env(safe-area-inset-bottom)]">
        <Button
          type="button"
          variant="ghost"
          aria-label={t('Переснять')}
          className="size-12 rounded-full bg-black/50 text-primary-foreground hover:bg-black/70 hover:text-primary-foreground"
          disabled={saving}
          onClick={onRetake}
        >
          <RotateCcw className="size-6" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          aria-pressed={once}
          className="h-11 min-w-0 flex-1 justify-center gap-3 rounded-full bg-black/40 px-3 text-primary-foreground hover:bg-black/60 hover:text-primary-foreground"
          disabled={saving}
          onClick={() => setOnce(!once)}
        >
          {once ? <span className="font-bold">1</span> : <Keep />}
          <span className="truncate">{t(once ? 'Показать один раз' : 'Оставить в чате')}</span>
        </Button>
        <Button
          type="button"
          aria-label={t('Отправить снимок')}
          className="size-12 rounded-full"
          disabled={saving || recipientIds.length === 0}
          onClick={handleSend}
        >
          <Send className="size-5" />
        </Button>
      </footer>
    </>
  )
}
