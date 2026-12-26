'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import type { UserCard } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { getMediaUrl } from '@/features/media/media.api'
import { getFollowingPage } from '@/features/profile/profile.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { openConversation, searchPartners } from './direct.api'

interface DialogNewChatProps {
  username: string
  children: ReactNode
}

export default function DialogNewChat({ username, children }: DialogNewChatProps) {
  const { t } = useText()
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState('')
  const [items, setItems] = useState<UserCard[] | null>(null)
  const [userId, setUserId] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const query = text.trim()

  // Без запроса показываем подписки, с запросом — поиск 004. Ответ на старый запрос не нужен.
  useEffect(() => {
    if (!open) return
    let active = true
    const load = async () => {
      const page = query ? null : await getFollowingPage(username)
      const users = query ? await searchPartners(query) : page?.items
      if (!active) return
      setError(users ? '' : 'Не удалось загрузить список.')
      setItems(users?.filter((el) => el.username !== username) ?? [])
      setUserId('')
    }
    const timer = setTimeout(load, query ? 300 : 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [open, query, username])

  const handleOpen = async () => {
    setSaving(true)
    const result = await openConversation({ userId })
    setSaving(false)
    if (typeof result === 'string') return setError(errorMessages[result])
    setOpen(false)
    router.push('/direct/' + result.id)
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>{children}</DialogTrigger>
      <DialogContent
        aria-describedby={undefined}
        className="direct flex h-[70dvh] max-h-[560px] flex-col gap-0 bg-background p-0 sm:max-w-[560px]"
      >
        {/* Заголовок */}
        <DialogTitle className="flex h-14 shrink-0 items-center justify-center border-b font-semibold">
          {t('Новое сообщение')}
        </DialogTitle>
        {/* Кому */}
        <div className="flex shrink-0 items-center gap-3 border-b px-4 py-1">
          <Label htmlFor="new-chat-search" className="font-semibold">
            {t('Кому:')}
          </Label>
          <Input
            id="new-chat-search"
            value={text}
            placeholder={t('Поиск...')}
            autoComplete="off"
            className="h-11 border-0 text-base focus-visible:ring-0 md:text-sm dark:bg-transparent"
            onChange={(event) => setText(event.target.value)}
          />
        </div>
        {/* Люди */}
        <RadioGroup
          value={userId}
          onValueChange={setUserId}
          aria-label={t('Собеседник')}
          className="flex min-h-0 flex-1 flex-col gap-0 overflow-y-auto py-2"
        >
          {items?.map((el) => (
            <Label
              key={el.id}
              htmlFor={'new-chat-' + el.id}
              className="flex items-center gap-3 px-4 py-2 font-normal hover:bg-accent"
            >
              <Avatar className="size-11">
                {el.avatarId && <AvatarImage src={getMediaUrl(el.avatarId)} alt="" />}
                <AvatarFallback>{el.username.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1 leading-normal">
                <span className="block truncate">{el.fullName || el.username}</span>
                <span className="block truncate text-muted-foreground">{el.username}</span>
              </span>
              <RadioGroupItem id={'new-chat-' + el.id} value={el.id} className="size-6" />
            </Label>
          ))}
          {!items && (
            <p role="status" className="p-4 text-center">
              {t('Загрузка…')}
            </p>
          )}
          {items?.length === 0 && !error && (
            <p role="status" className="p-4 text-center text-muted-foreground">
              {t(query ? 'Никого не нашли.' : 'Найдите человека по имени.')}
            </p>
          )}
        </RadioGroup>
        {error && (
          <p role="alert" className="p-3 text-center text-destructive">
            {t(error)}
          </p>
        )}
        {/* Открыть чат */}
        <div className="shrink-0 border-t p-4">
          <Button
            className="h-11 w-full font-semibold"
            disabled={!userId || saving}
            onClick={handleOpen}
          >
            {t('Чат')}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
