'use client'

import { useState } from 'react'
import { Send } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import DialogShare from './DialogShare'
import type { ShareContent } from './share'

interface ShareButtonProps {
  content: ShareContent
  path: string
  userId?: string
  // Story ҳангоми кушода будани равзана меистад.
  onPause?: (open: boolean) => void
}

export default function ShareButton({ content, path, userId, onPause }: ShareButtonProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)

  const handleOpen = (value: boolean) => {
    setOpen(value)
    onPause?.(value)
  }

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        aria-label={t('Поделиться')}
        className="size-11"
        onClick={() => handleOpen(true)}
      >
        <Send className="size-6" />
      </Button>
      {open && (
        <DialogShare
          content={content}
          path={path}
          userId={userId}
          onClose={() => handleOpen(false)}
        />
      )}
    </>
  )
}
