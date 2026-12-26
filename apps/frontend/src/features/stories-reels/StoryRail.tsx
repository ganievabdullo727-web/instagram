'use client'

import { useEffect, useState, type MouseEvent } from 'react'
import Link from 'next/link'
import { Plus } from 'lucide-react'
import type { Live, StoryAuthor, UserCard } from '@instagram/shared'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import StoryAvatar from './StoryAvatar'

interface StoryRailProps {
  user: UserCard
  authors: StoryAuthor[] | null
  lives?: Live[]
}

export default function StoryRail({ user, authors, lives }: StoryRailProps) {
  const { t } = useText()
  const [pendingId, setPendingId] = useState<string | null>(null)
  const own = authors?.find((el) => el.user.id === user.id)

  useEffect(() => {
    if (!pendingId) return
    const timer = setTimeout(() => setPendingId(null), 10_000)
    return () => clearTimeout(timer)
  }, [pendingId])

  const handleOpen = (event: MouseEvent<HTMLAnchorElement>, id: string) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey)
      return
    setPendingId(id)
  }

  return (
    <section
      aria-label={t('Истории')}
      className="flex gap-3 overflow-x-auto px-2 py-4 text-center text-xs [scrollbar-width:none]"
    >
      <Link
        href="/create/story"
        className="grid w-18 shrink-0 grid-cols-1 justify-items-center gap-1 rounded-lg"
      >
        {own ? (
          <span className="grid size-17 place-items-center rounded-full bg-muted">
            <Plus aria-hidden="true" className="size-7" />
          </span>
        ) : (
          <span className="relative grid size-17 place-items-center">
            <StoryAvatar user={user} large />
            <Plus
              aria-hidden="true"
              className="absolute right-0 bottom-0 size-6 rounded-full border-2 border-background bg-primary text-primary-foreground"
            />
          </span>
        )}
        {t('Добавить')}
      </Link>
      {lives?.map((el) => (
        <Link
          key={el.id}
          href={'/live/' + el.host.username}
          prefetch={false}
          aria-label={t('Эфир {name}', { name: el.host.username })}
          className="grid w-18 shrink-0 grid-cols-1 justify-items-center gap-1 rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="relative grid size-17 place-items-center rounded-full border-2 border-like">
            <StoryAvatar user={el.host} large />
            <span className="absolute -bottom-1 rounded-md border-2 border-background bg-like px-1 font-semibold text-white">
              {t('Эфир')}
            </span>
          </span>
          <span className="w-full truncate">{el.host.username}</span>
        </Link>
      ))}
      {authors?.map((el) => {
        const pending = pendingId === el.user.id
        const label = el.hasUnseen ? 'Новая история {name}' : 'Просмотрено {name}'
        return (
          <Link
            key={el.user.id}
            href={'/stories/' + el.user.username}
            prefetch={false}
            aria-label={t(label, { name: el.user.username })}
            aria-busy={pending || undefined}
            className="grid w-18 shrink-0 grid-cols-1 justify-items-center gap-1 rounded-lg focus-visible:ring-2 focus-visible:ring-ring"
            onClick={(event) => handleOpen(event, el.user.id)}
          >
            <span className="relative grid size-17 shrink-0 place-items-center rounded-full">
              <span
                aria-hidden="true"
                className={cn(
                  'absolute inset-0 rounded-full border-2',
                  el.hasUnseen
                    ? 'border-violet-600 dark:border-violet-400'
                    : 'border-muted-foreground/50',
                  pending &&
                    'motion-safe:animate-spin border-violet-300 border-t-violet-700 dark:border-violet-800 dark:border-t-violet-300',
                )}
              />
              <StoryAvatar user={el.user} large />
            </span>
            <span className="w-full truncate">
              {el.user.id === user.id ? t('Ваша история') : el.user.username}
            </span>
          </Link>
        )
      })}
      {!authors && (
        <p role="alert" className="self-center text-destructive">
          {t('Не удалось загрузить истории.')}
        </p>
      )}
    </section>
  )
}
