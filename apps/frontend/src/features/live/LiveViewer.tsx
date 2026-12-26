'use client'

import Link from 'next/link'
import { X } from 'lucide-react'
import type { Live } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import LiveScreen from './LiveScreen'
import { useLiveViewer } from './useLiveViewer'

interface LiveViewerProps {
  live: Live
}

export default function LiveViewer({ live }: LiveViewerProps) {
  const { t } = useText()
  const { stream, status } = useLiveViewer(live.id)

  if (status === 'ended' || status === 'full')
    return (
      <section className="grid justify-items-center gap-4 px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">
          {t(status === 'ended' ? 'Эфир завершён.' : 'Свободных мест нет.')}
        </h1>
        <Button asChild variant="secondary" className="h-11">
          <Link href="/">{t('На главную')}</Link>
        </Button>
      </section>
    )

  return (
    <div className="relative">
      <LiveScreen live={live} stream={stream} isHost={false}>
        <Button asChild variant="ghost" size="icon" className="size-11">
          <Link href="/" aria-label={t('Закрыть')}>
            <X className="size-6" />
          </Link>
        </Button>
      </LiveScreen>
      {status === 'loading' && (
        <p role="status" className="absolute inset-x-0 top-1/2 text-center text-white">
          {t('Соединяем…')}
        </p>
      )}
    </div>
  )
}
