'use client'

import type { UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'

interface MentionListProps {
  users: UserCard[]
  onSelect: (username: string) => void
}

// Дӯстон, вақте «@» менависанд.
export default function MentionList({ users, onSelect }: MentionListProps) {
  const { t } = useText()
  if (users.length === 0) return null
  return (
    <ul aria-label={t('Кого упомянуть')} className="rounded-xl border p-1">
      {users.map((el) => (
        <li key={el.id}>
          <Button
            type="button"
            variant="ghost"
            className="h-11 w-full justify-start gap-2 px-2 font-normal"
            onClick={() => onSelect(el.username)}
          >
            <UserAvatar user={el} className="size-8" />
            <span className="truncate font-semibold">{el.username}</span>
            <span className="truncate text-muted-foreground">{el.fullName}</span>
          </Button>
        </li>
      ))}
    </ul>
  )
}
