'use client'

import { useEffect, useState } from 'react'
import { Aperture, CircleCheck } from 'lucide-react'
import type { Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { openSnapshot } from './direct.api'

interface SnapshotMessageProps {
  message: Message
  isMine: boolean
  onChange: () => void
}

// Снимок в переписке. Открыть его может только получатель и только один раз.
export default function SnapshotMessage({ message, isMine, onChange }: SnapshotMessageProps) {
  const { t } = useText()
  const [url, setUrl] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const viewed = message.snapshot === 'VIEWED'

  useEffect(() => {
    if (!url) return
    return () => URL.revokeObjectURL(url)
  }, [url])

  const handleOpen = async () => {
    if (!message.mediaId || saving) return
    setSaving(true)
    setError('')
    const result = await openSnapshot(message.id, message.mediaId)
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    setUrl(URL.createObjectURL(result))
  }

  // Список сообщений обновляем после закрытия, чтобы окно со снимком не исчезло раньше времени.
  const handleClose = () => {
    setUrl('')
    onChange()
  }

  return (
    <>
      {!isMine && !viewed && (
        <Button
          type="button"
          className="h-11 rounded-[20px] px-4 font-semibold"
          disabled={saving}
          onClick={handleOpen}
        >
          <Aperture /> {t('Открыть снимок')}
        </Button>
      )}
      {(isMine || viewed) && (
        <p className="flex items-center gap-2 rounded-2xl border px-4 py-2 text-muted-foreground">
          {viewed ? <CircleCheck className="size-4" /> : <Aperture className="size-4" />}
          {t(viewed ? 'Снимок открыт' : 'Снимок отправлен')}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
      <Dialog open={url !== ''} onOpenChange={handleClose}>
        <DialogContent className="direct gap-3 rounded-2xl sm:max-w-[480px]">
          <DialogTitle className="text-center font-semibold">
            {t('Моментальный снимок')}
          </DialogTitle>
          {url && (
            <picture>
              <img
                src={url}
                alt={t('Моментальный снимок')}
                className="mx-auto max-h-[70dvh] rounded-2xl object-contain"
              />
            </picture>
          )}
          <DialogDescription className="text-center">
            {t('Закроете окно — и снимок исчезнет.')}
          </DialogDescription>
        </DialogContent>
      </Dialog>
    </>
  )
}
