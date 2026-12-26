'use client'

import { useState, type FormEvent } from 'react'
import { Radio } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useText } from '@/features/preferences/PreferencesProvider'
import LiveScreen from './LiveScreen'
import { useLiveHost } from './useLiveHost'

// Эфири ман: аввал ном, баъд камера.
export default function LiveHost() {
  const { t } = useText()
  const { live, stream, saving, message, start, stop } = useLiveHost()
  const [title, setTitle] = useState('')

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault()
    void start(title.trim())
  }

  if (live)
    return (
      <LiveScreen live={live} stream={stream} isHost>
        <Button variant="secondary" className="h-11" onClick={stop}>
          {t('Завершить')}
        </Button>
      </LiveScreen>
    )

  return (
    <form
      onSubmit={handleSubmit}
      className="mx-auto grid w-full max-w-md content-center gap-4 px-4 py-10"
    >
      <Radio aria-hidden="true" className="size-12" strokeWidth={1.5} />
      <h1 className="text-xl font-semibold">{t('Прямой эфир')}</h1>
      <p className="text-muted-foreground">
        {t('Подписчики получат уведомление. Одновременно смотреть могут до 12 человек.')}
      </p>
      <Label htmlFor="live-title">{t('О чём эфир')}</Label>
      <Input
        id="live-title"
        maxLength={80}
        className="h-11 text-base md:text-sm"
        value={title}
        onChange={(event) => setTitle(event.target.value)}
      />
      {message && <p role="alert">{t(message)}</p>}
      <Button type="submit" className="h-11 font-semibold" disabled={saving}>
        {t(saving ? 'Подождите…' : 'Начать эфир')}
      </Button>
    </form>
  )
}
