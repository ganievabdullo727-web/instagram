'use client'

import { useState } from 'react'
import type { UserCard } from '@instagram/shared'
import PeoplePicker from '@/features/direct/PeoplePicker'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { toggleCloseFriend } from './safety.api'

interface CloseFriendsListProps {
  username: string
  initialItems: UserCard[]
}

// Галочка мондӣ — фавран нигоҳ дошта мешавад.
export default function CloseFriendsList({ username, initialItems }: CloseFriendsListProps) {
  const { t } = useText()
  const [items, setItems] = useState(initialItems)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const handleChange = async (next: UserCard[]) => {
    if (saving) return
    const added = next.find((el) => !items.find((item) => item.id === el.id))
    const removed = items.find((el) => !next.find((item) => item.id === el.id))
    const user = added ?? removed
    if (!user) return
    setSaving(true)
    setError('')
    const code = await toggleCloseFriend(user.id, user === removed)
    setSaving(false)
    if (code) return setError(errorMessages[code])
    setItems(next)
  }

  return (
    <section className="flex h-[70dvh] flex-col rounded-xl border">
      <PeoplePicker
        username={username}
        multiple
        label="Найти:"
        selected={items}
        onChange={handleChange}
      />
      {error && (
        <p role="alert" className="p-3 text-destructive">
          {t(error)}
        </p>
      )}
    </section>
  )
}
