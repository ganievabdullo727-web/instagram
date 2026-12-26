'use client'

import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

// Сервер то 60 сония қабул мекунад. Як сония барои истодани сабт мемонем.
const maxRecordTime = 59_000

interface VoiceRecorderProps {
  onSend: (file: Blob) => void
  // Матни хато ё сатри холӣ.
  onClose: (error: string) => void
}

// Сабти овоз. Худаш сар мешавад, баромадӣ — микрофон хомӯш мешавад.
export default function VoiceRecorder({ onSend, onClose }: VoiceRecorderProps) {
  const { t } = useText()
  const [ready, setReady] = useState(false)
  const recorderRef = useRef<MediaRecorder | null>(null)
  // Функсияҳои навтарин, то сабт аз нав сар нашавад.
  const actions = useRef({ onSend, onClose })
  useEffect(() => {
    actions.current = { onSend, onClose }
  })

  useEffect(() => {
    let active = true
    let timer: ReturnType<typeof setTimeout> | undefined
    let stream: MediaStream | null = null
    const stopStream = () => {
      for (const el of stream?.getTracks() ?? []) el.stop()
    }
    const start = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ audio: true })
        // То иҷозат додан чатро пӯшида буданд.
        if (!active) return stopStream()
        const recorder = new MediaRecorder(stream)
        recorder.ondataavailable = (event) => {
          if (active) actions.current.onSend(event.data)
        }
        recorder.start()
        recorderRef.current = recorder
        timer = setTimeout(() => recorder.stop(), maxRecordTime)
        setReady(true)
      } catch {
        if (active) actions.current.onClose('Нет доступа к микрофону.')
      }
    }
    void start()
    return () => {
      active = false
      clearTimeout(timer)
      stopStream()
    }
  }, [])

  return (
    <div className="flex min-h-12 items-center gap-2 rounded-3xl border px-2">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('Удалить запись')}
        className="size-11 md:size-9"
        onClick={() => onClose('')}
      >
        <Trash2 className="size-6" />
      </Button>
      <p role="status" className="flex-1 text-destructive">
        {t(ready ? 'Идёт запись, до 1 минуты…' : 'Подождите…')}
      </p>
      <Button
        type="button"
        className="min-h-11 rounded-full font-semibold md:min-h-9"
        disabled={!ready}
        onClick={() => recorderRef.current?.stop()}
      >
        {t('Отправить запись')}
      </Button>
    </div>
  )
}
