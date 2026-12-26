'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Pause, Play, Send } from 'lucide-react'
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
import { playTrack, stopTrack, tracks } from './note-music'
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
  const [playing, setPlaying] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const { user, text, track } = note
  const song = tracks.find((el) => el.id === track)
  const name = user.fullName || user.username
  const title = t('Заметка от {name}', { name })

  useEffect(() => stopTrack, [])

  // Нажатие на заметку включает её музыку, закрытие окна выключает.
  const setMusic = (next: boolean) => {
    if (next && track) playTrack(track)
    else stopTrack()
    setPlaying(next && track !== null)
  }

  const handleOpen = (next: boolean) => {
    setMusic(next)
    setHours(Math.max(1, Math.ceil((Date.parse(note.expiresAt) - Date.now()) / hour)))
    setError('')
    setOpen(next)
  }

  const handleReply = async () => {
    setSaving(true)
    const result = await openConversation({ userId: user.id })
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    setMusic(false)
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
          <NoteTile user={user} text={text} track={track} />
          <span className="w-full truncate text-center text-xs font-normal">{name}</span>
        </Button>
      </DialogTrigger>
      <DialogContent className="direct justify-items-center gap-4 rounded-2xl text-center sm:max-w-[400px]">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <div className="flex min-h-48 items-end">
          <NoteTile user={user} text={text} track={track} large links />
        </div>
        <div>
          <p className="font-semibold">{name}</p>
          <DialogDescription>
            {user.username} · {t('исчезнет через {count} ч.', { count: hours })}
          </DialogDescription>
        </div>
        {song && (
          <Button
            type="button"
            variant="secondary"
            className="h-11 max-w-full rounded-full px-4 md:h-9"
            onClick={() => setMusic(!playing)}
          >
            {playing ? <Pause /> : <Play />}
            <span className="truncate">
              {t(playing ? 'Остановить {title}' : 'Слушать {title}', { title: t(song.title) })}
            </span>
          </Button>
        )}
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
