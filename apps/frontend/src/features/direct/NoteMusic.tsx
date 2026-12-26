'use client'

import { useEffect, useState } from 'react'
import { Pause, Play } from 'lucide-react'
import type { NoteTrack } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import { playTrack, stopTrack, tracks } from './note-music'

interface NoteMusicProps {
  selected: NoteTrack | null
  onSelect: (track: NoteTrack) => void
}

// Рӯйхати мусиқӣ: аз чап гӯш мекунем, номро пахш кунем — интихоб мешавад.
export default function NoteMusic({ selected, onSelect }: NoteMusicProps) {
  const { t } = useText()
  const [playing, setPlaying] = useState<NoteTrack | null>(null)

  useEffect(() => stopTrack, [])

  const handlePlay = (id: NoteTrack) => {
    if (playing === id) stopTrack()
    else playTrack(id)
    setPlaying(playing === id ? null : id)
  }

  return (
    <ul aria-label={t('Музыка')} className="max-h-48 overflow-y-auto rounded-xl border p-1">
      {tracks.map((el) => (
        <li key={el.id} className={cn('flex rounded-lg', el.id === selected && 'bg-accent')}>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t(playing === el.id ? 'Остановить {title}' : 'Слушать {title}', {
              title: t(el.title),
            })}
            className="size-11 shrink-0"
            onClick={() => handlePlay(el.id)}
          >
            {playing === el.id ? <Pause /> : <Play />}
          </Button>
          <Button
            type="button"
            variant="ghost"
            aria-pressed={el.id === selected}
            className="h-11 min-w-0 flex-1 justify-between gap-2 px-2 font-normal"
            onClick={() => onSelect(el.id)}
          >
            <span className="truncate font-semibold">{t(el.title)}</span>
            <span className="text-xs text-muted-foreground">{t(el.mood)}</span>
          </Button>
        </li>
      ))}
    </ul>
  )
}
