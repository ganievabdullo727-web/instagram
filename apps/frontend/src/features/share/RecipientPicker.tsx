'use client'

import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import type { UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { getConversationsPage } from '@/features/direct/direct.api'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { searchUsers } from '@/features/search/search.api'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'

export type Recipient = { user: UserCard; conversationId?: string; canSend: boolean }

interface RecipientPickerProps {
  userId?: string
  selected: Recipient | null
  disabled: boolean
  onSelect: (recipient: Recipient | null) => void
}

// Ба кӣ мефиристем: чатҳои охирин ё ҷустуҷӯ аз рӯи ном.
export default function RecipientPicker({
  userId,
  selected,
  disabled,
  onSelect,
}: RecipientPickerProps) {
  const { t } = useText()
  const [query, setQuery] = useState('')
  const [items, setItems] = useState<Recipient[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    const text = query.trim()
    const load = async () => {
      let found: Recipient[] | undefined
      if (text) {
        const users = await searchUsers(text, 'preview')
        const others = users?.filter((el) => el.id !== userId)
        found = others?.map((el) => ({ user: el, canSend: true }))
      } else {
        const page = await getConversationsPage()
        found = page?.items.map((el) => ({
          user: el.user,
          conversationId: el.id,
          canSend: el.canSend,
        }))
      }
      if (!active) return
      setItems(found ?? [])
      setError(found ? '' : errorMessages.SERVER_ERROR)
      setLoading(false)
    }
    const timer = setTimeout(load, text ? 300 : 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, userId])

  const handleSearch = (value: string) => {
    if (value === query) return
    setQuery(value)
    setItems([])
    setLoading(true)
    setError('')
    onSelect(null)
  }

  return (
    <>
      <div className="relative mx-4">
        <Search className="absolute top-3 left-3 size-4 text-muted-foreground" />
        <Input
          aria-label={t('Поиск')}
          placeholder={t('Поиск')}
          className="h-10 border-0 bg-secondary pl-10"
          disabled={disabled}
          value={query}
          onChange={(event) => handleSearch(event.target.value)}
        />
      </div>
      <div className="min-h-32 flex-1 overflow-y-auto px-4 py-2 sm:max-h-[48dvh] sm:flex-auto">
        {loading && <Skeleton className="h-24 w-full" />}
        {error && (
          <p role="alert" className="text-center text-destructive">
            {t(error)}
          </p>
        )}
        {!loading && !error && items.length === 0 && (
          <p className="text-center text-muted-foreground">
            {t(query.trim() ? 'Никого не найдено.' : 'Пока нет диалогов.')}
          </p>
        )}
        <div className="grid grid-cols-3 gap-y-1 sm:grid-cols-4">
          {items.map((el) => (
            <Button
              key={el.user.id}
              type="button"
              variant="ghost"
              aria-label={el.user.username}
              aria-pressed={selected?.user.id === el.user.id}
              disabled={disabled || !el.canSend}
              className="h-auto min-w-0 flex-col gap-2 px-2 py-3"
              onClick={() => onSelect(el)}
            >
              <UserAvatar
                user={el.user}
                className={cn(
                  'size-16',
                  selected?.user.id === el.user.id &&
                    'ring-2 ring-primary ring-offset-2 ring-offset-popover',
                )}
              />
              <span className="w-full truncate text-xs">
                {el.user.fullName || el.user.username}
              </span>
            </Button>
          ))}
        </div>
      </div>
    </>
  )
}
