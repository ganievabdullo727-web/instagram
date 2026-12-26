'use client'

import { useState, type FormEvent } from 'react'
import { AtSign, Music, Plus, X } from 'lucide-react'
import type { CurrentUser, ErrorCode, Note, NoteTrack, UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getFollowingPage } from '@/features/profile/profile.api'
import { errorMessages } from '@/lib/error-messages'
import { deleteNote, saveNote } from './direct.api'
import { stopTrack, tracks } from './note-music'
import NoteMusic from './NoteMusic'
import NoteTile from './NoteTile'

// Последнее слово, которое начинается с @: по нему подбираем друзей.
const mentionPattern = /@([A-Za-z0-9._]*)$/

interface DialogMyNoteProps {
  user: CurrentUser
  note: Note | null
  onChange: (note: Note | null) => void
}

export default function DialogMyNote({ user, note, onChange }: DialogMyNoteProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [track, setTrack] = useState<NoteTrack | null>(null)
  const [musicOpen, setMusicOpen] = useState(false)
  const [friends, setFriends] = useState<UserCard[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const title = t(note ? 'Изменить заметку' : 'Добавить заметку')
  const song = tracks.find((el) => el.id === track)
  // Музыка занимает три знака из 60.
  const maxLength = track ? 57 : 60
  const canShare = (text.trim() !== '' || track !== null) && text.length <= maxLength
  const typed = text.match(mentionPattern)?.[1].toLowerCase()
  const suggestions =
    typed === undefined
      ? []
      : friends.filter((el) => el.username.startsWith(typed) && el.username !== typed).slice(0, 4)

  const handleOpen = async (next: boolean) => {
    if (saving) return
    stopTrack()
    setText(note?.text ?? '')
    setTrack(note?.track ?? null)
    setMusicOpen(false)
    setError('')
    setOpen(next)
    if (!next) return
    const page = await getFollowingPage(user.username)
    if (page) setFriends(page.items)
  }

  // Окно закрывается только после ответа сервера, при отказе текст остаётся.
  const finish = (result: Note | ErrorCode | undefined) => {
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    stopTrack()
    onChange(result ?? null)
    setOpen(false)
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !canShare) return
    setSaving(true)
    finish(await saveNote({ text: text.trim(), track }))
  }

  const handleDelete = async () => {
    setSaving(true)
    finish(await deleteNote())
  }

  const handleMention = (username: string) => {
    setText(text.replace(mentionPattern, '@' + username + ' '))
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          aria-label={title}
          className="relative h-auto w-24 shrink-0 snap-start flex-col gap-1.5 px-0 py-1"
        >
          <NoteTile
            user={user}
            text={note?.text ?? t('Ваши мысли…')}
            track={note?.track}
            empty={!note}
          />
          {!note && (
            <span className="absolute right-3 bottom-6 z-10 flex size-6 items-center justify-center rounded-full border-2 border-background bg-primary text-primary-foreground">
              <Plus className="size-4" />
            </span>
          )}
          <span className="w-full truncate text-center text-xs font-normal text-muted-foreground">
            {t('Ваша заметка')}
          </span>
        </Button>
      </DialogTrigger>
      <DialogContent className="direct max-h-[90dvh] gap-4 overflow-y-auto rounded-2xl sm:max-w-[400px]">
        <DialogTitle className="text-center font-semibold">{title}</DialogTitle>
        {/* Так заметку увидят друзья */}
        <div aria-hidden className="flex min-h-44 items-end justify-center">
          <NoteTile
            user={user}
            text={text.trim() || (track ? '' : t('Ваши мысли…'))}
            track={track}
            empty={!text.trim() && !track}
            large
          />
        </div>
        <form onSubmit={onSubmit} className="flex min-w-0 flex-col gap-3">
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
          {/* Друзья для упоминания */}
          {suggestions.length > 0 && (
            <ul aria-label={t('Кого упомянуть')} className="rounded-xl border p-1">
              {suggestions.map((el) => (
                <li key={el.id}>
                  <Button
                    type="button"
                    variant="ghost"
                    className="h-11 w-full justify-start gap-2 px-2 font-normal"
                    onClick={() => handleMention(el.username)}
                  >
                    <Avatar className="size-8">
                      {el.avatarId && <AvatarImage src={getMediaUrl(el.avatarId)} alt="" />}
                      <AvatarFallback>{el.username.slice(0, 1).toUpperCase()}</AvatarFallback>
                    </Avatar>
                    <span className="truncate font-semibold">{el.username}</span>
                    <span className="truncate text-muted-foreground">{el.fullName}</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
          {/* Музыка и упоминание */}
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="secondary"
              aria-expanded={musicOpen}
              className="h-11 min-w-0 shrink rounded-full px-4 md:h-9"
              onClick={() => setMusicOpen(!musicOpen)}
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
                  setTrack(null)
                }}
              >
                <X />
              </Button>
            )}
            <Button
              type="button"
              variant="secondary"
              className="h-11 shrink-0 rounded-full px-4 md:h-9"
              onClick={() =>
                setText((text + (text && !text.endsWith(' ') ? ' @' : '@')).slice(0, 60))
              }
            >
              <AtSign /> {t('Упомянуть')}
            </Button>
          </div>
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
      </DialogContent>
    </Dialog>
  )
}
