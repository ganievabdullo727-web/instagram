'use client'

import { useState } from 'react'
import { Plus } from 'lucide-react'
import type { CurrentUser, Note } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { useText } from '@/features/preferences/PreferencesProvider'
import NoteForm from './NoteForm'
import NoteTile from './NoteTile'

interface DialogMyNoteProps {
  user: CurrentUser
  note: Note | null
  onChange: (note: Note | null) => void
}

export default function DialogMyNote({ user, note, onChange }: DialogMyNoteProps) {
  const { t } = useText()
  const [open, setOpen] = useState(false)
  const [saving, setSaving] = useState(false)
  const title = t(note ? 'Изменить заметку' : 'Добавить заметку')

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && setOpen(next)}>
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
        <NoteForm
          user={user}
          note={note}
          saving={saving}
          onSaving={setSaving}
          onDone={(result) => {
            onChange(result)
            setOpen(false)
          }}
        />
      </DialogContent>
    </Dialog>
  )
}
