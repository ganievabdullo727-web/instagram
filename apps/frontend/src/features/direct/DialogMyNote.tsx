'use client'

import { useState, type FormEvent } from 'react'
import { Plus } from 'lucide-react'
import type { CurrentUser, ErrorCode, Note } from '@instagram/shared'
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
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { deleteNote, saveNote } from './direct.api'
import NoteTile from './NoteTile'

const maxLength = 60

interface DialogMyNoteProps {
  user: CurrentUser
  note: Note | null
  onChange: (note: Note | null) => void
}

export default function DialogMyNote({ user, note, onChange }: DialogMyNoteProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const title = t(note ? 'Изменить заметку' : 'Добавить заметку')

  const handleOpen = (next: boolean) => {
    if (saving) return
    setText(note?.text ?? '')
    setError('')
    setOpen(next)
  }

  // Окно закрывается только после ответа сервера, при отказе текст остаётся.
  const finish = (result: Note | ErrorCode | undefined) => {
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    onChange(result ?? null)
    setOpen(false)
  }

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (saving || !text.trim()) return
    setSaving(true)
    finish(await saveNote(text.trim()))
  }

  const handleDelete = async () => {
    setSaving(true)
    finish(await deleteNote())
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
          <NoteTile user={user} text={note?.text ?? t('Ваши мысли…')} empty={!note} />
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
      <DialogContent className="gap-5 rounded-2xl sm:max-w-[400px]">
        <DialogTitle className="text-center font-semibold">{title}</DialogTitle>
        {/* Так заметку увидят друзья */}
        <div aria-hidden className="flex min-h-44 items-end justify-center">
          <NoteTile user={user} text={text.trim() || t('Ваши мысли…')} empty={!text.trim()} large />
        </div>
        <form onSubmit={onSubmit} className="flex flex-col gap-3">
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
          <div className="flex justify-between gap-4 text-xs text-muted-foreground">
            <DialogDescription className="text-xs">
              {t('Заметка видна взаимным подпискам в течение 24 часов.')}
            </DialogDescription>
            <span className="shrink-0">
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
            disabled={saving || !text.trim()}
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
