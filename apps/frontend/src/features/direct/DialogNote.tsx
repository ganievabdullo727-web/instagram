'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Send } from 'lucide-react'
import type { Note } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { openConversation } from './direct.api'
import NoteTile from './NoteTile'

const hour = 60 * 60 * 1000

interface DialogNoteProps {
  note: Note
}

// Заметка друга. Ответить на неё можно обычным сообщением в чате.
export default function DialogNote({ note }: DialogNoteProps) {
  const router = useRouter()
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [hours, setHours] = useState(0)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { user, text } = note
  const name = user.fullName || user.username
  const title = t('Заметка от {name}', { name })

  const handleOpen = (next: boolean) => {
    setHours(Math.max(1, Math.ceil((Date.parse(note.expiresAt) - Date.now()) / hour)))
    setError('')
    setOpen(next)
  }

  const handleReply = async () => {
    setSaving(true)
    const result = await openConversation({ userId: user.id })
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    setOpen(false)
    router.push('/direct/' + result.id)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={title}
          className="h-auto w-24 shrink-0 snap-start flex-col gap-1.5 px-0 py-1"
        >
          <NoteTile user={user} text={text} />
          <span className="w-full truncate text-center text-xs font-normal">{name}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="justify-items-center gap-4 rounded-2xl text-center sm:max-w-[400px]">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <div className="flex min-h-48 items-end">
          <NoteTile user={user} text={text} large />
        </div>
        <div>
          <p className="font-semibold">{name}</p>
          <DialogDescription>
            {user.username} · {t('исчезнет через {count} ч.', { count: hours })}
          </DialogDescription>
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {t(error)}
          </p>
        )}
        <Button
          type="button"
          className="h-11 w-full rounded-xl font-semibold"
          disabled={saving}
          onClick={handleReply}
        >
          <Send /> {t('Ответить в чате')}
        </Button>
      </DialogContent>
    </Dialog>
  )
}
