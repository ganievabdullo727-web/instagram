'use client'

import { useEffect, useState } from 'react'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { useText } from '@/features/preferences/PreferencesProvider'
import { disablePush, enablePush, getSubscription, isPushSupported } from './push'

export default function PushSwitch() {
  const { t } = useText()
  const [status, setStatus] = useState<'loading' | 'unsupported' | 'on' | 'off'>('loading')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    const load = async () => {
      if (!isPushSupported()) return setStatus('unsupported')
      setStatus((await getSubscription()) ? 'on' : 'off')
    }
    void load()
  }, [])

  const handleChange = async (enabled: boolean) => {
    setSaving(true)
    setError('')
    const message = enabled ? await enablePush() : await disablePush()
    setSaving(false)
    if (message) return setError(message)
    setStatus(enabled ? 'on' : 'off')
  }

  if (status === 'unsupported')
    return (
      <p role="status" className="rounded-xl border p-4">
        {t(
          'Этот браузер не умеет присылать уведомления. На iPhone сначала добавьте сайт на экран «Домой».',
        )}
      </p>
    )

  return (
    <div className="grid gap-2">
      <Label
        htmlFor="push"
        className="flex min-h-11 items-center justify-between rounded-xl border p-4 font-normal"
      >
        <span className="grid gap-1">
          <span className="font-semibold">{t('Уведомления на этом устройстве')}</span>
          <span className="text-muted-foreground">
            {t('Приходят, даже когда сайт закрыт. Текст сообщений в них не показываем.')}
          </span>
        </span>
        <Switch
          id="push"
          checked={status === 'on'}
          disabled={saving || status === 'loading'}
          onCheckedChange={handleChange}
        />
      </Label>
      {error && (
        <p role="alert" className="text-destructive">
          {t(error)}
        </p>
      )}
    </div>
  )
}
