'use client'

import { Hourglass, Reply, X } from 'lucide-react'
import type { Message } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getTime } from './chat-time'
import { getPreview } from './preview'

interface MessageFormTopProps {
  error: string
  saving: boolean
  replyTo: Message | null
  openAt: string
  onRetry?: () => void
  onCancelReply: () => void
  onCancelCapsule: () => void
}

// Болои майдони навиштан: хато, ба кӣ ҷавоб медиҳам, капсула кай мекушояд.
export default function MessageFormTop({
  error,
  saving,
  replyTo,
  openAt,
  onRetry,
  onCancelReply,
  onCancelCapsule,
}: MessageFormTopProps) {
  const { language, t } = useText()
  const rowClass = 'flex items-center gap-2 px-3 text-sm text-muted-foreground'

  return (
    <>
      {error && (
        <div className="flex items-center justify-center gap-2 pb-2">
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
          {onRetry && (
            <Button
              type="button"
              variant="ghost"
              className="min-h-11 md:min-h-8"
              disabled={saving}
              onClick={onRetry}
            >
              {t('Повторить')}
            </Button>
          )}
        </div>
      )}
      {replyTo && (
        <div className={rowClass}>
          <Reply aria-hidden="true" className="size-4 shrink-0" />
          <p className="min-w-0 flex-1 truncate">
            {t('Ответ на: {text}', { text: getPreview(replyTo, t) })}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:size-9"
            aria-label={t('Не отвечать')}
            onClick={onCancelReply}
          >
            <X />
          </Button>
        </div>
      )}
      {openAt && (
        <div className={rowClass}>
          <Hourglass aria-hidden="true" className="size-4 shrink-0" />
          <p className="min-w-0 flex-1 truncate">
            {t('Откроется {time}', { time: getTime(openAt, language) })}
          </p>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-11 md:size-9"
            aria-label={t('Убрать капсулу')}
            onClick={onCancelCapsule}
          >
            <X />
          </Button>
        </div>
      )}
      {saving && (
        <p role="status" className="sr-only">
          {t('Отправка…')}
        </p>
      )}
    </>
  )
}
