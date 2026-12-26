'use client'

import { useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { Users } from 'lucide-react'
import type { UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { openConversation } from './direct.api'
import { createGroup } from './groups.api'
import PeoplePicker from './PeoplePicker'

interface DialogNewChatProps {
  username: string
  children: ReactNode
}

// Чати нав бо як одам ё гурӯҳ бо якчанд одам.
export default function DialogNewChat({ username, children }: DialogNewChatProps) {
  const { t } = useText()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [isGroup, setIsGroup] = useState(false)
  const [title, setTitle] = useState('')
  const [selected, setSelected] = useState<UserCard[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const canCreate = selected.length > 0 && (!isGroup || title.trim() !== '')

  const handleOpen = (value: boolean) => {
    setOpen(value)
    setIsGroup(false)
    setTitle('')
    setSelected([])
    setError('')
  }

  const handleCreate = async () => {
    if (!canCreate || saving) return
    setSaving(true)
    setError('')
    const result = isGroup
      ? await createGroup(
          title.trim(),
          selected.map((el) => el.id),
        )
      : await openConversation({ userId: selected[0].id })
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    handleOpen(false)
    router.push('/direct/' + result.id)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="direct flex h-[70dvh] max-h-[560px] flex-col gap-0 bg-background p-0 sm:max-w-[560px]"
      >
        <DialogTitle className="flex h-14 shrink-0 items-center justify-center border-b font-semibold">
          {t(isGroup ? 'Новая группа' : 'Новое сообщение')}
        </DialogTitle>
        {!isGroup && (
          <Button
            variant="ghost"
            className="h-12 shrink-0 justify-start gap-3 rounded-none border-0 border-b border-border px-4"
            onClick={() => {
              setIsGroup(true)
              setSelected([])
            }}
          >
            <Users className="size-5" /> {t('Создать группу')}
          </Button>
        )}
        {isGroup && (
          <Input
            aria-label={t('Название группы')}
            placeholder={t('Название группы')}
            maxLength={60}
            autoFocus
            className="h-12 shrink-0 rounded-none border-0 border-b border-border px-4 text-base focus-visible:ring-0 md:text-sm dark:bg-transparent"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        )}
        <PeoplePicker
          username={username}
          multiple={isGroup}
          selected={selected}
          onChange={setSelected}
        />
        {error && (
          <p role="alert" className="p-3 text-center text-destructive">
            {t(error)}
          </p>
        )}
        <div className="shrink-0 border-t p-4">
          <Button
            className="h-11 w-full font-semibold"
            disabled={!canCreate || saving}
            onClick={handleCreate}
          >
            {t(isGroup ? 'Создать' : 'Чат')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
