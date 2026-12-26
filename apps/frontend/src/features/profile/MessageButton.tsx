'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { openConversation } from '@/features/direct/direct.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'

interface MessageButtonProps {
  userId: string
}

// Аз профил рост ба чат.
export default function MessageButton({ userId }: MessageButtonProps) {
  const { t } = useText()
  const router = useRouter()
  const [saving, setSaving] = useState(false)

  const handleOpen = async () => {
    if (saving) return
    setSaving(true)
    const chat = await openConversation({ userId })
    setSaving(false)
    if (typeof chat === 'string') return toast.error(t(errorMessages[chat]))
    router.push('/direct/' + chat.id)
  }

  return (
    <Button
      variant="secondary"
      className="min-h-11 w-full font-semibold md:min-h-9"
      disabled={saving}
      onClick={handleOpen}
    >
      {t('Сообщение')}
    </Button>
  )
}
