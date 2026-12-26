'use client'

import { useEffect, useState, type FormEvent } from 'react'
import type { CurrentUser, ErrorCode, Note, NoteTrack, UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { DialogDescription } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getFollowingPage } from '@/features/profile/profile.api'
import { errorMessages } from '@/lib/error-messages'
import MentionList from './MentionList'
import { stopTrack } from './note-music'
import { deleteNote, saveNote } from './notes.api'
import NoteMusic from './NoteMusic'
import NoteTile from './NoteTile'
import NoteTools from './NoteTools'

// Калимаи охирин бо @: аз рӯи он дӯстонро меҷӯем.
const mentionPattern = /@([A-Za-z0-9._]*)$/

interface NoteFormProps {
  user: CurrentUser
  note: Note | null
  saving: boolean
  onSaving: (saving: boolean) => void
  onDone: (note: Note | null) => void
}

export default function NoteForm({ user, note, saving, onSaving, onDone }: NoteFormProps) {
  const { t } = useText()
  const [text, setText] = useState(note?.text ?? '')
  const [track, setTrack] = useState<NoteTrack | null>(note?.track ?? null)
  const [musicOpen, setMusicOpen] = useState(false)
  const [friends, setFriends] = useState<UserCard[]>([])
  const [error, setError] = useState('')
  // Музыка аз 60 аломат сетоашро мегирад.
  const maxLength = track ? 57 : 60
  const canShare = (text.trim() !== '' || track !== null) && text.length <= maxLength
  const typed = text.match(mentionPattern)?.[1].toLowerCase()
  const suggestions = friends
    .filter((el) => typed !== undefined && el.username.startsWith(typed) && el.username !== typed)
    .slice(0, 4)

  useEffect(() => {
    const load = async () => {
      const page = await getFollowingPage(user.username)
      if (page) setFriends(page.items)
    }
    void load()
    return stopTrack
  }, [user.username])

  // Сервер рад кард — матн мемонад, равзана пӯшида намешавад.
  const finish = (result: Note | ErrorCode | undefined) => {
    onSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    onDone(result ?? null)
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !canShare) return
    onSaving(true)
    finish(await saveNote({ text: text.trim(), track }))
  }

  const handleDelete = async () => {
    onSaving(true)
    finish(await deleteNote())
  }

  return (
    <>
      {/* Дӯстон заметкаро ҳамин хел мебинанд */}
      <div aria-hidden className="flex min-h-44 items-end justify-center">
        <NoteTile
          user={user}
          text={text.trim() || (track ? '' : t('Ваши мысли…'))}
          track={track}
          empty={!text.trim() && !track}
          large
        />
      </div>
      <form onSubmit={handleSubmit} className="flex min-w-0 flex-col gap-3">
        <Label htmlFor="direct-note-text" className="sr-only">
          {t('Текст заметки')}
        </Label>
        <Textarea
          id="direct-note-text"
          value={text}
          rows={2}
          maxLength={maxLength}
          placeholder={t('Поделитесь мыслью…')}
          className="min-h-16 resize-none rounded-xl text-base md:text-sm"
          onChange={(event) => setText(event.target.value)}
        />
        <MentionList
          users={suggestions}
          onSelect={(username) => setText(text.replace(mentionPattern, '@' + username + ' '))}
        />
        <NoteTools
          track={track}
          musicOpen={musicOpen}
          onMusic={() => setMusicOpen(!musicOpen)}
          onRemoveTrack={() => setTrack(null)}
          onMention={() =>
            setText((text + (text && !text.endsWith(' ') ? ' @' : '@')).slice(0, 60))
          }
        />
        {musicOpen && <NoteMusic selected={track} onSelect={setTrack} />}
        <div className="flex justify-between gap-4 text-xs text-muted-foreground">
          <DialogDescription className="text-xs">
            {t('Заметка видна взаимным подпискам в течение 24 часов.')}
          </DialogDescription>
          <span className={text.length > maxLength ? 'shrink-0 text-destructive' : 'shrink-0'}>
            {text.length}/{maxLength}
          </span>
        </div>
        {error && (
          <p role="alert" className="text-center text-sm text-destructive">
            {t(error)}
          </p>
        )}
        <Button
          type="submit"
          className="h-11 rounded-xl font-semibold"
          disabled={saving || !canShare}
        >
          {t('Поделиться')}
        </Button>
        {note && (
          <Button
            type="button"
            variant="ghost"
            className="h-11 rounded-xl text-destructive"
            disabled={saving}
            onClick={handleDelete}
          >
            {t('Удалить заметку')}
          </Button>
        )}
      </form>
    </>
  )
}
