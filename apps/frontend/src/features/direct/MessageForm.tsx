'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, Image as ImageIcon, Mic, Smile, Trash2 } from 'lucide-react'
import type { ErrorCode, Message, SendMessageInput } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Textarea } from '@/components/ui/textarea'
import { uploadMedia } from '@/features/media/media.api'
import { socket } from '@/features/notifications/live-events'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { sendMessage } from './direct.api'
import DialogCamera from './DialogCamera'
import { messageEmojis } from './emoji'

// Сервер принимает до 60 секунд. Секунда запаса — на остановку записи.
const maxRecordTime = 59_000
// Собеседник скрывает «печатает…» через 3 секунды, поэтому повторяем чаще.
const typingPause = 2_000

interface MessageFormProps {
  conversationId: string
  partnerName: string
  onSend: (message: Message) => void
  onBlock: () => void
}

export default function MessageForm({
  conversationId,
  partnerName,
  onSend,
  onBlock,
}: MessageFormProps) {
  const { t } = useText()
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [recording, setRecording] = useState(false)
  // Файл, который не удалось отправить: его можно послать ещё раз.
  const [failedFile, setFailedFile] = useState<Blob | null>(null)
  const [error, setError] = useState('')
  const formRef = useRef<HTMLFormElement>(null)
  const fileRef = useRef<HTMLInputElement>(null)
  const recorderRef = useRef<MediaRecorder | null>(null)
  const recordTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const typingTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)

  // Останавливает запись и микрофон. Без отправки запись пропадает.
  const stopRecord = (send: boolean) => {
    clearTimeout(recordTimer.current)
    const recorder = recorderRef.current
    recorderRef.current = null
    if (!recorder) return
    if (!send) recorder.ondataavailable = null
    if (recorder.state !== 'inactive') recorder.stop()
    for (const el of recorder.stream.getTracks()) el.stop()
  }

  useEffect(() => {
    return () => {
      clearTimeout(typingTimer.current)
      clearTimeout(recordTimer.current)
      const recorder = recorderRef.current
      if (!recorder) return
      recorder.ondataavailable = null
      for (const el of recorder.stream.getTracks()) el.stop()
    }
  }, [])

  const showError = (code: ErrorCode) => {
    setError(errorMessages[code])
    if (code === 'CHAT_BLOCKED') onBlock()
  }

  const send = async (input: SendMessageInput) => {
    const result = await sendMessage(conversationId, input)
    if (typeof result === 'string') {
      showError(result)
      return false
    }
    setError('')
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
    setSaving(true)
    setFailedFile(null)
    setError('')
    const media = await uploadMedia(file, 'MESSAGE')
    if (typeof media === 'string') showError(media)
    const sent = typeof media !== 'string' && (await send({ mediaId: media.mediaId }))
    if (!sent) setFailedFile(file)
    setSaving(false)
  }

  const handleRecord = async () => {
    setError('')
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Пока браузер спрашивал разрешение, чат могли закрыть.
      if (!formRef.current) {
        for (const el of stream.getTracks()) el.stop()
        return
      }
      const recorder = new MediaRecorder(stream)
      recorder.ondataavailable = (event) => void handleFile(event.data)
      recorder.start()
      recorderRef.current = recorder
      recordTimer.current = setTimeout(() => {
        setRecording(false)
        stopRecord(true)
      }, maxRecordTime)
      setRecording(true)
    } catch {
      setError('Нет доступа к микрофону.')
    }
  }

  const handleStop = (send: boolean) => {
    setRecording(false)
    stopRecord(send)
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
    <form ref={formRef} onSubmit={onSubmit} className="shrink-0 px-2 py-3 md:p-4">
      {/* Ошибка */}
      {error && (
        <div className="flex items-center justify-center gap-2 pb-2">
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
          {failedFile && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 md:min-h-8"
              disabled={saving}
              onClick={() => handleFile(failedFile)}
            >
              {t('Повторить')}
            </Button>
          )}
        </div>
      )}
      {/* Запись голоса */}
      {recording && (
        <div className="flex min-h-12 items-center gap-2 rounded-3xl border px-2">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('Удалить запись')}
            className="size-11 md:size-9"
            onClick={() => handleStop(false)}
          >
            <Trash2 className="size-6" />
          </Button>
          <p role="status" className="flex-1 text-destructive">
            {t('Идёт запись, до 1 минуты…')}
          </p>
          <Button
            type="button"
            className="min-h-11 rounded-full font-semibold md:min-h-9"
            onClick={() => handleStop(true)}
          >
            {t('Отправить запись')}
          </Button>
        </div>
      )}
      {/* Текст, эмодзи, голос и фото */}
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
            className="max-h-30 min-h-0 flex-1 resize-none border-0 px-1.5 text-base placeholder:truncate focus-visible:ring-0 md:text-sm dark:bg-transparent"
            onChange={(event) => handleText(event.target.value)}
            onKeyDown={(event) => {
              if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return
              event.preventDefault()
              void onSubmit()
            }}
          />
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('Эмодзи')}
                className="size-11 md:size-9"
              >
                <Smile className="size-6" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="grid w-auto grid-cols-6">
              {messageEmojis.map((el) => (
                <DropdownMenuItem
                  key={el}
                  aria-label={t('Вставить {emoji}', { emoji: el })}
                  className="size-11 justify-center text-2xl md:size-9"
                  onSelect={() => handleText(text + el)}
                >
                  {el}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          {text.trim() && (
            <Button
              type="submit"
              variant="ghost"
              className="min-h-11 font-semibold text-primary md:min-h-9"
              disabled={saving}
            >
              {t('Отправить')}
            </Button>
          )}
          {!text.trim() && (
            <>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('Записать голосовое сообщение')}
                className="size-11 md:size-9"
                disabled={saving}
                onClick={handleRecord}
              >
                <Mic className="size-6" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label={t('Отправить фото')}
                className="size-11 md:size-9"
                disabled={saving}
                onClick={() => fileRef.current?.click()}
              >
                <ImageIcon className="size-6" />
              </Button>
            </>
          )}
          <input
            ref={fileRef}
            type="file"
            hidden
            aria-label={t('Фото для сообщения')}
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => {
              const file = event.target.files?.[0]
              event.target.value = ''
              if (file) void handleFile(file)
            }}
          />
        </div>
      )}
      {saving && (
        <p role="status" className="sr-only">
          {t('Отправка…')}
        </p>
      )}
    </form>
  )
}
