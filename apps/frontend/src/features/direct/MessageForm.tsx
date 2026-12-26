'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera } from 'lucide-react'
import type { ErrorCode, Message, SendMessageInput } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { uploadMedia } from '@/features/media/media.api'
import { socket } from '@/features/notifications/live-events'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import CapsuleButton from './CapsuleButton'
import DialogCamera from './DialogCamera'
import { sendMessage } from './direct.api'
import EmojiMenu from './EmojiMenu'
import MessageAttach from './MessageAttach'
import MessageFormTop from './MessageFormTop'
import VoiceRecorder from './VoiceRecorder'

// Дар он тараф «печатает…» баъди 3 сония меравад, барои ҳамин зудтар такрор мекунем.
const typingPause = 2_000

interface MessageFormProps {
  conversationId: string
  partnerName: string
  replyTo: Message | null
  onCancelReply: () => void
  onSend: (message: Message) => void
  onBlock: () => void
}

export default function MessageForm({
  conversationId,
  partnerName,
  replyTo,
  onCancelReply,
  onSend,
  onBlock,
}: MessageFormProps) {
  const { t } = useText()
  const [text, setText] = useState('')
  // Кай капсула кушода мешавад. Холӣ — паёми оддӣ.
  const [openAt, setOpenAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [recording, setRecording] = useState(false)
  // Файле, ки нарафт: онро боз фиристодан мумкин.
  const [failedFile, setFailedFile] = useState<Blob | null>(null)
  const [error, setError] = useState('')
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  useEffect(() => () => clearTimeout(typingTimer.current), [])

  const showError = (code: ErrorCode) => {
    setError(errorMessages[code])
    if (code === 'CHAT_BLOCKED') onBlock()
  }

  const send = async (input: SendMessageInput) => {
    const extra: SendMessageInput = {}
    if (replyTo) extra.replyToId = replyTo.id
    if (openAt) extra.openAt = new Date(openAt).toISOString()
    const result = await sendMessage(conversationId, { ...input, ...extra })
    if (typeof result === 'string') {
      showError(result)
      return false
    }
    setError('')
    setOpenAt('')
    onSend(result)
    return true
  }

  const onSubmit = async (event?: FormEvent) => {
    event?.preventDefault()
    if (saving || !text.trim()) return
    setSaving(true)
    if (await send({ text: text.trim() })) setText('')
    setSaving(false)
  }

  const handleFile = async (file: Blob) => {
    setRecording(false)
    setSaving(true)
    setFailedFile(null)
    setError('')
    const media = await uploadMedia(file, 'MESSAGE')
    if (typeof media === 'string') showError(media)
    const sent = typeof media !== 'string' && (await send({ mediaId: media.mediaId }))
    if (!sent) setFailedFile(file)
    setSaving(false)
  }

  const handleText = (value: string) => {
    setText(value)
    if (!value.trim() || typingTimer.current) return
    socket.volatile.emit('typing', conversationId)
    typingTimer.current = setTimeout(() => {
      typingTimer.current = undefined
    }, typingPause)
  }

  return (
    <form onSubmit={onSubmit} className="shrink-0 px-2 py-3 md:p-4">
      <MessageFormTop
        error={error}
        saving={saving}
        replyTo={replyTo}
        openAt={openAt}
        onRetry={failedFile ? () => handleFile(failedFile) : undefined}
        onCancelReply={onCancelReply}
        onCancelCapsule={() => setOpenAt('')}
      />
      {recording && (
        <VoiceRecorder
          onSend={handleFile}
          onClose={(message) => {
            setRecording(false)
            setError(message)
          }}
        />
      )}
      {!recording && (
        <div className="flex min-h-12 items-center rounded-3xl border pr-0.5 pl-1.5 md:px-2">
          <DialogCamera chat={{ id: conversationId, name: partnerName }} onSend={onSend}>
            <Button
              type="button"
              size="icon"
              aria-label={t('Моментальный снимок')}
              className="size-10 rounded-full"
              disabled={saving}
            >
              <Camera className="size-5" />
            </Button>
          </DialogCamera>
          <Textarea
            value={text}
            rows={1}
            maxLength={5000}
            aria-label={t('Сообщение')}
            placeholder={t('Напишите сообщение…')}
            className="max-h-30 min-h-0 flex-1 resize-none border-0 px-1 text-base placeholder:truncate focus-visible:ring-0 md:text-sm dark:bg-transparent"
            onChange={(event) => handleText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              void onSubmit()
            }}
          />
          <EmojiMenu onSelect={(emoji) => handleText(text + emoji)} />
          {text.trim() && (
            <>
              <CapsuleButton onSelect={setOpenAt} />
              <Button
                type="submit"
                variant="ghost"
                className="min-h-11 font-semibold text-primary md:min-h-9"
                disabled={saving}
              >
                {t('Отправить')}
              </Button>
            </>
          )}
          {!text.trim() && (
            <MessageAttach
              disabled={saving}
              onRecord={() => {
                setError('')
                setRecording(true)
              }}
              onFile={handleFile}
            />
          )}
        </div>
      )}
    </form>
  )
}
