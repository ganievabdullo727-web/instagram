'use client'

import { useEffect, useState, type FormEvent } from 'react'
import type { CurrentUser, UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { api } from '@/lib/api'

interface PreviewNote {
  user: UserCard
  text: string
  expiresAt: string
}

interface PreviewNotes {
  own: PreviewNote | null
  items: PreviewNote[]
}

const notesPath = '/preview/notes'
const maxLength = 60

export default function DirectNotes({ user }: { user: CurrentUser }) {
  const { t } = useText()
  const [notes, setNotes] = useState<PreviewNotes | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [loadError, setLoadError] = useState(false)
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const own = notes?.own
  const ownAction = own ? 'Изменить заметку' : 'Добавить заметку'

  useEffect(() => {
    let active = true
    const load = async () => {
      try {
        const response = await api.get<PreviewNotes>(notesPath)
        if (!active) return
        setNotes(response.data)
        setLoadError(false)
      } catch {
        if (active) setLoadError(true)
      }
    }
    void load()
    return () => {
      active = false
    }
  }, [attempt])

  useEffect(() => {
    if (!notes) return
    const expirations = notes.items.map((el) => Date.parse(el.expiresAt))
    if (notes.own) expirations.push(Date.parse(notes.own.expiresAt))
    if (expirations.length === 0) return
    const timer = setTimeout(
      () => {
        const now = Date.now()
        setNotes((current) => {
          if (!current) return current
          const own = current.own
          return {
            own: own && Date.parse(own.expiresAt) > now ? own : null,
            items: current.items.filter((el) => Date.parse(el.expiresAt) > now),
          }
        })
      },
      Math.max(0, Math.min(...expirations) - Date.now()),
    )
    return () => clearTimeout(timer)
  }, [notes])

  const handleOpen = (next: boolean) => {
    if (saving) return
    if (next) {
      setText(own?.text ?? '')
      setError('')
    }
    setOpen(next)
  }

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const draft = text.trim()
    if (!draft || draft.length > maxLength || saving) return
    setSaving(true)
    setError('')
    try {
      const response = await api.put<PreviewNote>(notesPath, { text: draft })
      setNotes((prev) => ({ own: response.data, items: prev?.items ?? [] }))
      setOpen(false)
    } catch {
      setError('Не удалось сохранить заметку.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    try {
      await api.delete(notesPath)
      setNotes((prev) => ({ own: null, items: prev?.items ?? [] }))
      setOpen(false)
    } catch {
      setError('Не удалось удалить заметку.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <section aria-label={t('Заметки')} className="shrink-0 border-b px-3 py-2">
      {loadError && (
        <div className="flex items-center justify-between gap-2 text-sm text-muted-foreground">
          <p role="alert">{t('Не удалось загрузить заметки.')}</p>
          <Button variant="ghost" size="sm" onClick={() => setAttempt(attempt + 1)}>
            {t('Повторить')}
          </Button>
        </div>
      )}
      {!notes && !loadError && (
        <p role="status" className="p-2 text-sm">
          {t('Загрузка…')}
        </p>
      )}
      {notes && (
        <div className="flex gap-2 overflow-x-auto p-1 [scrollbar-width:thin]">
          <Dialog open={open} onOpenChange={handleOpen}>
            <DialogTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                aria-label={t(ownAction)}
                className="h-auto w-23 shrink-0 flex-col gap-1 px-1 py-1"
              >
                <NoteTile
                  user={user}
                  text={own?.text ?? t('Добавить заметку')}
                  name={t('Ваша заметка')}
                />
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogTitle>{t(ownAction)}</DialogTitle>
              <DialogDescription>
                {t('Заметка видна взаимным подпискам в течение 24 часов.')}
              </DialogDescription>
              <form onSubmit={onSubmit} className="grid gap-3">
                <Label htmlFor="direct-note-text">{t('Текст заметки')}</Label>
                <Textarea
                  id="direct-note-text"
                  name="text"
                  rows={3}
                  value={text}
                  maxLength={maxLength}
                  onChange={(event) => setText(event.target.value)}
                />
                <p className="text-right text-xs text-muted-foreground">
                  {text.length}/{maxLength}
                </p>
                {error && (
                  <p role="alert" className="text-sm text-destructive">
                    {t(error)}
                  </p>
                )}
                <DialogFooter>
                  {own && (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={saving}
                      onClick={handleDelete}
                    >
                      {t('Удалить')}
                    </Button>
                  )}
                  <Button type="submit" disabled={saving || !text.trim()}>
                    {t('Сохранить')}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>
          {notes.items.map((el) => {
            const name = el.user.fullName || el.user.username
            const title = t('Заметка от {name}', { name })
            return (
              <Dialog key={el.user.id}>
                <DialogTrigger asChild>
                  <Button
                    type="button"
                    variant="ghost"
                    aria-label={title}
                    className="h-auto w-23 shrink-0 flex-col gap-1 px-1 py-1"
                  >
                    <NoteTile user={el.user} text={el.text} name={name} />
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogTitle>{title}</DialogTitle>
                  <DialogDescription className="whitespace-pre-wrap wrap-anywhere text-foreground">
                    {el.text}
                  </DialogDescription>
                </DialogContent>
              </Dialog>
            )
          })}
        </div>
      )}
    </section>
  )
}

function NoteTile({ user, text, name }: { user: UserCard; text: string; name: string }) {
  return (
    <>
      <span className="z-10 flex h-8 w-full items-center justify-center rounded-xl border bg-popover px-1.5 text-popover-foreground">
        <span className="line-clamp-2 wrap-anywhere whitespace-normal text-center text-[11px] leading-3">
          {text}
        </span>
      </span>
      <Avatar className="-mt-3 size-12 border-2 border-background">
        {user.avatarId && <AvatarImage src={getMediaUrl(user.avatarId)} alt="" />}
        <AvatarFallback>{user.username.slice(0, 1).toUpperCase()}</AvatarFallback>
      </Avatar>
      <span className="w-full truncate text-center text-xs font-normal">{name}</span>
    </>
  )
}
