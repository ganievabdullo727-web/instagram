'use client'

import { AtSign, Music, X } from 'lucide-react'
import type { NoteTrack } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { stopTrack, tracks } from './note-music'

interface NoteToolsProps {
  track: NoteTrack | null
  musicOpen: boolean
  onMusic: () => void
  onRemoveTrack: () => void
  onMention: () => void
}

// Тугмаҳо зери матни заметка: музыка ва @.
export default function NoteTools(props: NoteToolsProps) {
  const { track, musicOpen, onMusic, onRemoveTrack, onMention } = props
  const { t } = useText()
  const song = tracks.find((el) => el.id === track)
  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        variant="secondary"
        aria-expanded={musicOpen}
        className="h-11 min-w-0 shrink rounded-full px-4 md:h-9"
        onClick={onMusic}
      >
        <Music /> <span className="truncate">{song ? t(song.title) : t('Музыка')}</span>
      </Button>
      {song && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label={t('Убрать музыку')}
          className="size-11 shrink-0 rounded-full md:size-9"
          onClick={() => {
            stopTrack()
            onRemoveTrack()
          }}
        >
          <X />
        </Button>
      )}
      <Button
        type="button"
        variant="secondary"
        className="h-11 shrink-0 rounded-full px-4 md:h-9"
        onClick={onMention}
      >
        <AtSign /> {t('Упомянуть')}
      </Button>
    </div>
  )
}
