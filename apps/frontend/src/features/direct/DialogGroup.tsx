'use client'

import { useState } from 'react'
import { UserPlus, X } from 'lucide-react'
import type { Conversation, ErrorCode, UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import PersonRow from '@/features/interface/PersonRow'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { addMembers, removeMember, renameGroup } from './groups.api'
import PeoplePicker from './PeoplePicker'

interface DialogGroupProps {
  chat: Conversation
  userId: string
  onChange: () => void
  onClose: () => void
}

// Аъзоёни гурӯҳ. Админ ном иваз мекунад, одам илова ё хориҷ мекунад.
export default function DialogGroup({ chat, userId, onChange, onClose }: DialogGroupProps) {
  const { t } = useText()
  const [title, setTitle] = useState(chat.title ?? '')
  const [adding, setAdding] = useState(false)
  const [selected, setSelected] = useState<UserCard[]>([])
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const me = chat.members.find((el) => el.id === userId)
  const isRenamed = title.trim() !== '' && title.trim() !== chat.title

  // Ҳар амал як хел тамом мешавад: хато ё чати нав.
  const finish = (code: ErrorCode | undefined) => {
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setError('')
    setAdding(false)
    setSelected([])
    onChange()
  }

  const handleRename = async () => {
    setSaving(true)
    finish(await renameGroup(chat.id, title.trim()))
  }

  const handleAdd = async () => {
    setSaving(true)
    const userIds = selected.map((el) => el.id)
    finish(await addMembers(chat.id, userIds))
  }

  const handleRemove = async (memberId: string) => {
    setSaving(true)
    finish(await removeMember(chat.id, memberId))
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        aria-describedby={undefined}
        className="direct flex h-[70dvh] max-h-[560px] flex-col gap-0 bg-background p-0 sm:max-w-md"
      >
        <DialogTitle className="flex h-14 shrink-0 items-center justify-center border-b font-semibold">
          {t(adding ? 'Добавить людей' : 'Участники')}
        </DialogTitle>
        {error && (
          <p role="alert" className="p-3 text-center text-destructive">
            {t(error)}
          </p>
        )}
        {adding && (
          <>
            <PeoplePicker
              username={me?.username ?? ''}
              multiple
              selected={selected}
              hiddenIds={chat.members.map((el) => el.id)}
              onChange={setSelected}
            />
            <div className="grid shrink-0 grid-cols-2 gap-2 border-t p-4">
              <Button variant="outline" className="h-11" onClick={() => setAdding(false)}>
                {t('Отмена')}
              </Button>
              <Button
                className="h-11"
                disabled={saving || selected.length === 0}
                onClick={handleAdd}
              >
                {t('Добавить')}
              </Button>
            </div>
          </>
        )}
        {!adding && (
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-3">
            {chat.isAdmin && (
              <>
                <div className="flex gap-2">
                  <Input
                    aria-label={t('Название группы')}
                    maxLength={60}
                    className="h-11 text-base md:text-sm"
                    value={title}
                    onChange={(event) => setTitle(event.target.value)}
                  />
                  <Button className="h-11" disabled={saving || !isRenamed} onClick={handleRename}>
                    {t('Сохранить')}
                  </Button>
                </div>
                <Button
                  variant="ghost"
                  className="my-2 h-11 w-full justify-start px-1"
                  onClick={() => setAdding(true)}
                >
                  <UserPlus /> {t('Добавить людей')}
                </Button>
              </>
            )}
            {chat.members.map((el) => (
              <PersonRow key={el.id} user={el}>
                {chat.isAdmin && el.id !== userId && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-11"
                    aria-label={t('Убрать {name} из группы', { name: el.username })}
                    disabled={saving}
                    onClick={() => handleRemove(el.id)}
                  >
                    <X />
                  </Button>
                )}
              </PersonRow>
            ))}
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
