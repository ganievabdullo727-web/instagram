'use client'

import { useState } from 'react'
import { Link as LinkIcon, Share2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useText } from '@/features/preferences/PreferencesProvider'
import { copyLink } from './share'

interface ShareLinksProps {
  path: string
  initialLink?: string
  onCopied: () => void
}

// Линкро нусха кардан ё ба барномаи дигар (Telegram, WhatsApp) додан.
export default function ShareLinks({ path, initialLink, onCopied }: ShareLinksProps) {
  const { t } = useText()
  const [manualLink, setManualLink] = useState(initialLink)
  const [saving, setSaving] = useState(false)

  const handleCopy = async () => {
    if (saving) return
    setSaving(true)
    const link = await copyLink(path)
    setSaving(false)
    if (link) return setManualLink(link)
    toast.success(t('Ссылка скопирована'))
    onCopied()
  }

  const handleOther = async () => {
    try {
      await navigator.share({ url: window.location.origin + path })
    } catch {
      // Одам равзанаро пӯшид, ин хато нест.
    }
  }

  return (
    <>
      {manualLink && (
        <div className="grid w-full gap-2">
          <p role="alert" className="text-sm">
            {t('Не удалось скопировать автоматически. Скопируйте ссылку вручную.')}
          </p>
          <Label htmlFor="share-link" className="sr-only">
            {t('Ссылка на публикацию')}
          </Label>
          <Input id="share-link" className="select-all" value={manualLink} readOnly />
        </div>
      )}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="ghost"
          className="h-auto flex-col gap-2 px-1 text-xs"
          disabled={saving}
          onClick={handleCopy}
        >
          <span className="grid size-12 place-items-center rounded-full bg-secondary">
            <LinkIcon className="size-5" />
          </span>
          {t('Копировать ссылку')}
        </Button>
        {'share' in navigator && (
          <Button
            type="button"
            variant="ghost"
            className="h-auto flex-col gap-2 px-1 text-xs"
            onClick={handleOther}
          >
            <span className="grid size-12 place-items-center rounded-full bg-secondary">
              <Share2 className="size-5" />
            </span>
            {t('Другие приложения')}
          </Button>
        )}
      </div>
    </>
  )
}
