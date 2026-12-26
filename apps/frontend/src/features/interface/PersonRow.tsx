import type { ReactNode } from 'react'
import Link from 'next/link'
import type { UserCard } from '@instagram/shared'
import UserAvatar from './UserAvatar'

interface PersonRowProps {
  user: UserCard
  // Тугма дар тарафи рост.
  children?: ReactNode
}

// Як сатри рӯйхати одамон: сурат, ном ва тугма.
export default function PersonRow({ user, children }: PersonRowProps) {
  return (
    <div className="flex items-center gap-3 py-2">
      <Link
        href={'/profile/' + user.username}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
      >
        <UserAvatar user={user} className="size-11" />
        <span className="min-w-0">
          <span className="block truncate font-semibold">{user.username}</span>
          <span className="block truncate text-muted-foreground">{user.fullName}</span>
        </span>
      </Link>
      {children}
    </div>
  )
}
