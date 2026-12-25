'use client'

import { useEffect, useState } from 'react'
import { Link as LinkIcon, Search, X } from 'lucide-react'
import { toast } from 'sonner'
import type { UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { getConversationsPage, openConversation, sendMessage } from '@/features/direct/direct.api'
import { getMediaUrl } from '@/features/media/media.api'
import { searchUsers } from '@/features/search/search.api'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'

interface DialogSharePostProps {
  postId: string
  userId?: string
  initialLink?: string
  onClose: () => void
}

type Recipient = { user: UserCard; conversationId?: string; canSend: boolean }

export async function copyPostLink(postId: string) {
  const link = window.location.origin + '/p/' + postId
  try {
    await navigator.clipboard.writeText(link)
    toast.success('Ссылка скопирована')
  } catch {
    return link
  }
}

export default function DialogSharePost({
  postId,
  userId,
  initialLink,
  onClose,
}: DialogSharePostProps) {
  const [query, setQuery] = useState('')
  const [manualLink, setManualLink] = useState(initialLink)
  const [items, setItems] = useState<Recipient[]>([])
  const [selected, setSelected] = useState<Recipient | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [listError, setListError] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const text = query.trim()
    const timer = setTimeout(
      async () => {
        if (text) {
          const users = await searchUsers(text, 'preview')
          if (!active) return
          if (users) {
            const recipients = users.filter((el) => el.id !== userId)
            setItems(recipients.map((el) => ({ user: el, canSend: true })))
          } else setListError('Не удалось выполнить поиск.')
        } else {
          const page = await getConversationsPage()
          if (!active) return
          if (page) {
            setItems(
              page.items.map((el) => ({
                user: el.user,
                conversationId: el.id,
                canSend: el.canSend,
              })),
            )
          } else setListError('Не удалось загрузить диалоги.')
        }
        setLoading(false)
      },
      text ? 300 : 0,
    )
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, userId])

  const handleSearch = (value: string) => {
    if (value === query) return
    setQuery(value)
    setItems([])
    setSelected(null)
    setLoading(true)
    setListError('')
    setError('')
  }

  const handleCopy = async () => {
    if (saving) return
    setSaving(true)
    setError('')
    const link = await copyPostLink(postId)
    setSaving(false)
    if (link) return setManualLink(link)
    onClose()
  }

  const handleSend = async () => {
    if (!selected?.canSend || saving) return
    setSaving(true)
    setError('')
    let conversationId = selected.conversationId
    if (!conversationId) {
      const chat = await openConversation({ userId: selected.user.id })
      if (typeof chat === 'string' || !chat.canSend) {
        setSaving(false)
        return setError(errorMessages[typeof chat === 'string' ? chat : 'CHAT_BLOCKED'])
      }
      conversationId = chat.id
      setSelected({ ...selected, conversationId })
    }
    const result = await sendMessage(conversationId, { postId })
    if (typeof result === 'string') {
      setSaving(false)
      return setError(errorMessages[result])
    }
    toast.success('Публикация отправлена')
    onClose()
  }

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onClose()}>
      <DialogContent
        showCloseButton={false}
        className="flex h-dvh max-w-full flex-col gap-3 rounded-none p-0 sm:h-auto sm:max-h-[90dvh] sm:max-w-[548px] sm:rounded-3xl"
      >
        {/* Заголовок и поиск */}
        <div className="relative grid min-h-12 place-items-center">
          <DialogClose asChild>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="absolute left-3 size-11"
              disabled={saving}
              aria-label="Закрыть"
            >
              <X className="size-6" />
            </Button>
          </DialogClose>
          <DialogTitle>Поделиться</DialogTitle>
          <DialogDescription className="sr-only">
            Выберите получателя или скопируйте ссылку.
          </DialogDescription>
        </div>
        <div className="relative mx-4">
          <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
          <Input
            aria-label="Поиск"
            placeholder="Поиск"
            className="h-10 border-0 bg-secondary pl-10"
            disabled={saving}
            value={query}
            onChange={(event) => handleSearch(event.target.value)}
          />
        </div>
        {/* Получатели */}
        <div className="min-h-32 flex-1 overflow-y-auto px-4 py-2 sm:max-h-[48dvh] sm:flex-auto">
          {loading && <Skeleton className="h-24 w-full" />}
          {listError && (
            <p role="status" className="text-center text-muted-foreground">
              {listError}
            </p>
          )}
          {!loading && !listError && items.length === 0 && (
            <p className="text-center text-muted-foreground">
              {query.trim() ? 'Никого не найдено.' : 'Пока нет диалогов.'}
            </p>
          )}
          <div className="grid grid-cols-2 gap-y-3 sm:grid-cols-4">
            {items.map((el) => (
              <Button
                key={el.user.id}
                type="button"
                variant="ghost"
                aria-label={el.user.username}
                aria-pressed={selected?.user.id === el.user.id}
                disabled={saving || !el.canSend}
                className="h-auto min-w-0 flex-col gap-2 px-2 py-3"
                onClick={() => {
                  setSelected(el)
                  setError('')
                }}
              >
                <Avatar
                  className={cn(
                    'size-16',
                    selected?.user.id === el.user.id && 'ring-2 ring-primary',
                  )}
                >
                  {el.user.avatarId && <AvatarImage src={getMediaUrl(el.user.avatarId)} alt="" />}
                  <AvatarFallback>{el.user.username.slice(0, 1).toUpperCase()}</AvatarFallback>
                </Avatar>
                <span className="w-full truncate text-xs">
                  {el.user.fullName || el.user.username}
                </span>
              </Button>
            ))}
          </div>
        </div>
        {/* Отправка и ссылка */}
        {manualLink && (
          <div className="grid gap-2 px-4">
            <p role="alert" className="text-sm">
              Не удалось скопировать автоматически. Скопируйте ссылку вручную.
            </p>
            <Label htmlFor="post-link" className="sr-only">
              Ссылка на публикацию
            </Label>
            <Input id="post-link" className="select-all" value={manualLink} readOnly />
          </div>
        )}
        {error && (
          <p role="alert" className="px-4 text-destructive">
            {error}
          </p>
        )}
        <div className="flex items-center justify-between gap-4 border-t p-4">
          <Button
            type="button"
            variant="ghost"
            className="h-auto flex-col gap-2 px-1 text-xs"
            disabled={saving}
            onClick={handleCopy}
          >
            <span className="grid size-12 place-items-center rounded-full bg-secondary">
              <LinkIcon className="size-5" />
            </span>
            Копировать ссылку
          </Button>
          {selected && (
            <Button type="button" className="h-11" disabled={saving} onClick={handleSend}>
              Отправить
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
