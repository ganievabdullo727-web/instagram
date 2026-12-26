'use client'

import { useState } from 'react'
import { X } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { openConversation } from '@/features/direct/direct.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import RecipientPicker, { type Recipient } from './RecipientPicker'
import ShareLinks from './ShareLinks'
import { sendContent, type ShareContent } from './share'

interface DialogShareProps {
  content: ShareContent
  // Паёми forward линк надорад.
  path?: string
  userId?: string
  // Линке, ки браузер нусха карда натавонист.
  initialLink?: string
  onClose: () => void
}

export default function DialogShare({
  content,
  path,
  userId,
  initialLink,
  onClose,
}: DialogShareProps) {
  const { t } = useText()
  const [selected, setSelected] = useState<Recipient | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSend = async () => {
    if (!selected?.canSend || saving) return
    setSaving(true)
    setError('')
    let conversationId = selected.conversationId
    if (!conversationId) {
      const chat = await openConversation({ userId: selected.user.id })
      if (typeof chat === 'string' || !chat.canSend) {
        setSaving(false)
        return setError(errorMessages[typeof chat === 'string' ? chat : 'CHAT_BLOCKED'])
      }
      conversationId = chat.id
      setSelected({ ...selected, conversationId })
    }
    const code = await sendContent(conversationId, content)
    if (code) {
      setSaving(false)
      return setError(errorMessages[code])
    }
    toast.success(t('Отправлено'))
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-dvh max-w-full flex-col gap-3 rounded-none p-0 sm:h-auto sm:max-h-[90dvh] sm:max-w-[548px] sm:rounded-2xl"
      >
        <div className="relative grid min-h-12 place-items-center">
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute left-3 size-11"
              disabled={saving}
              aria-label={t('Закрыть')}
            >
              <X className="size-6" />
            </Button>
          </DialogClose>
          <DialogTitle>{t(path ? 'Поделиться' : 'Переслать')}</DialogTitle>
          <DialogDescription className="sr-only">
            {t('Выберите получателя или скопируйте ссылку.')}
          </DialogDescription>
        </div>
        <RecipientPicker
          userId={userId}
          selected={selected}
          disabled={saving}
          onSelect={(el) => {
            setSelected(el)
            setError('')
          }}
        />
        {error && (
          <p role="alert" className="px-4 text-destructive">
            {t(error)}
          </p>
        )}
        <div className="flex flex-wrap items-center justify-between gap-4 border-t p-4">
          {path && <ShareLinks path={path} initialLink={initialLink} onCopied={onClose} />}
          {selected && (
            <Button
              type="button"
              className="ml-auto h-11 px-6"
              disabled={saving}
              onClick={handleSend}
            >
              {t('Отправить')}
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
