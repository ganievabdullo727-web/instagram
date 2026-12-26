'use client'

import { useState } from 'react'
import { Copy } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'

interface CopyProfileLinkProps {
  username: string
}

export default function CopyProfileLink({ username }: CopyProfileLinkProps) {
  const { t } = useText()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const handleCopy = async () => {
    setSaving(true)
    setError('')
    try {
      await navigator.clipboard.writeText(window.location.origin + '/profile/' + username)
      toast.success(t('Ссылка скопирована'))
    } catch {
      setError('Не удалось скопировать ссылку.')
    }
    setSaving(false)
  }
  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 shrink-0 md:size-9"
        disabled={saving}
        onClick={handleCopy}
        aria-label={t('Скопировать ссылку на профиль')}
        title={t('Скопировать ссылку на профиль')}
      >
        <Copy className="size-5" />
      </Button>
      {error && (
        <p role="alert" className="w-full text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </>
  )
}
