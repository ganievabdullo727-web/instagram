'use client'

import { useEffect, useState } from 'react'
import type { UserCard } from '@instagram/shared'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getFollowingPage } from '@/features/profile/profile.api'
import { searchPartners } from './direct.api'

interface PeoplePickerProps {
  username: string
  // Якчанд одам — барои гурӯҳ.
  multiple: boolean
  label?: string
  selected: UserCard[]
  // Онҳое, ки аллакай дар гурӯҳанд.
  hiddenIds?: string[]
  onChange: (users: UserCard[]) => void
}

// Ҷустуҷӯ ва рӯйхати одамон. Бе ҷустуҷӯ — онҳое, ки обуна ҳастам.
export default function PeoplePicker({
  username,
  multiple,
  label = 'Кому:',
  selected,
  hiddenIds = [],
  onChange,
}: PeoplePickerProps) {
  const { t } = useText()
  const [text, setText] = useState('')
  const [items, setItems] = useState<UserCard[] | null>(null)
  const [error, setError] = useState('')
  const query = text.trim()

  useEffect(() => {
    let active = true
    const load = async () => {
      const page = query ? null : await getFollowingPage(username)
      const users = query ? await searchPartners(query) : page?.items
      if (!active) return
      setError(users ? '' : 'Не удалось загрузить список.')
      setItems(users?.filter((el) => el.username !== username) ?? [])
    }
    const timer = setTimeout(load, query ? 300 : 0)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query, username])

  const isSelected = (user: UserCard) => selected.find((el) => el.id === user.id) !== undefined
  const handleSelect = (user: UserCard) => {
    if (!multiple) return onChange([user])
    onChange(isSelected(user) ? selected.filter((el) => el.id !== user.id) : [...selected, user])
  }

  // Интихобшудаҳо ҳангоми ҷустуҷӯ ҳам дар боло мемонанд.
  const found = items?.filter((el) => !isSelected(el) && !hiddenIds.includes(el.id)) ?? []
  const visible = multiple ? [...selected, ...found] : (items ?? [])

  return (
    <>
      <div className="flex shrink-0 items-center gap-3 border-b px-4 py-1">
        <Label htmlFor="new-chat-search" className="font-semibold">
          {t(label)}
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
      <div
        role={multiple ? 'group' : 'radiogroup'}
        aria-label={t(multiple ? 'Люди' : 'Собеседник')}
        className="flex min-h-0 flex-1 flex-col overflow-y-auto py-2"
      >
        {visible.map((el) => (
          <Label
            key={el.id}
            htmlFor={'new-chat-' + el.id}
            className="flex items-center gap-3 px-4 py-2 font-normal hover:bg-accent"
          >
            <UserAvatar user={el} className="size-11" />
            <span className="min-w-0 flex-1 leading-normal">
              <span className="block truncate">{el.fullName || el.username}</span>
              <span className="block truncate text-muted-foreground">{el.username}</span>
            </span>
            <input
              id={'new-chat-' + el.id}
              type={multiple ? 'checkbox' : 'radio'}
              name="new-chat"
              checked={isSelected(el)}
              className="size-5 accent-primary"
              onChange={() => handleSelect(el)}
            />
          </Label>
        ))}
        {!items && (
          <p role="status" className="p-4 text-center">
            {t('Загрузка…')}
          </p>
        )}
        {items && visible.length === 0 && !error && (
          <p role="status" className="p-4 text-center text-muted-foreground">
            {t(query ? 'Никого не нашли.' : 'Найдите человека по имени.')}
          </p>
        )}
        {error && (
          <p role="alert" className="p-3 text-center text-destructive">
            {t(error)}
          </p>
        )}
      </div>
    </>
  )
}
