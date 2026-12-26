'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Bookmark } from 'lucide-react'
import type { GridItem } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { errorMessages } from '@/lib/error-messages'
import { toggleSavedPost, toggleSavedReel } from './explore.api'

interface BookmarkButtonProps {
  id: string
  type: GridItem['type']
  initialSaved: boolean
  onUnavailable?: () => void
}

export default function BookmarkButton({
  id,
  type,
  initialSaved,
  onUnavailable,
}: BookmarkButtonProps) {
  const { t } = useText()
  const router = useRouter()
  const [saved, setSaved] = useState(initialSaved)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleSave = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const code =
      type === 'POST' ? await toggleSavedPost(id, saved) : await toggleSavedReel(id, saved)
    setSaving(false)
    if (code) {
      if (code === 'NOT_FOUND' || code === 'FORBIDDEN') {
        if (onUnavailable) return onUnavailable()
        router.refresh()
      }
      return setError(errorMessages[code])
    }
    setSaved(!saved)
    router.refresh()
  }

  return (
    <div className="ml-auto flex min-w-0 flex-col items-end">
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="size-11 md:size-9"
        aria-label={t(saved ? 'Убрать из сохранённого' : 'Сохранить')}
        aria-pressed={saved}
        disabled={saving}
        onClick={handleSave}
      >
        <Bookmark className={cn('size-6', saved && 'fill-current')} />
      </Button>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {t(error)}
        </p>
      )}
    </div>
  )
}
