'use client'

import Link from 'next/link'
import { useEffect, useRef, useState } from 'react'
import type { SearchHistoryItem, UserCard } from '@instagram/shared'
import { Search, X } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { getMediaUrl } from '@/features/media/media.api'
import SearchHistory from './SearchHistory'
import { searchUsers } from './search.api'

interface SearchResult {
  query: string
  users: UserCard[] | null
}

interface SearchBoxProps {
  initialHistory?: SearchHistoryItem[] | null
}

export default function SearchBox({ initialHistory }: SearchBoxProps) {
  const input = useRef<HTMLInputElement>(null)
  const [initialItems, setInitialItems] = useState(initialHistory)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [pendingSearches, setPendingSearches] = useState(0)
  const text = query.trim()
  const currentResult = result?.query === text ? result : null

  useEffect(() => {
    if (!text) return

    let active = true
    const timer = setTimeout(async () => {
      setPendingSearches((previous) => previous + 1)
      try {
        const users = await searchUsers(text)
        if (active) setResult({ query: text, users })
      } finally {
        setPendingSearches((previous) => previous - 1)
      }
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [text, attempt])

  const handleChange = (value: string) => {
    if (value.trim() !== text) {
      setResult(null)
      setInitialItems(undefined)
    }
    setQuery(value)
  }

  const handleSelect = (value: string) => {
    handleChange(value)
    input.current?.focus()
  }

  const handleRetry = () => {
    setResult(null)
    setAttempt((previous) => previous + 1)
    input.current?.focus()
  }

  return (
    <section role="search" aria-label="Поиск по аккаунтам" className="grid min-w-0 gap-4">
      <div className="relative flex items-center">
        <Label htmlFor="search-users" className="sr-only">
          Поиск пользователей
        </Label>
        <Search
          className="pointer-events-none absolute left-3 size-4 text-muted-foreground"
          aria-hidden="true"
        />
        <Input
          ref={input}
          type="search"
          id="search-users"
          aria-invalid={currentResult?.users === null}
          placeholder="Имя или имя пользователя"
          autoComplete="off"
          maxLength={100}
          value={query}
          onChange={(event) => handleChange(event.currentTarget.value)}
          className="h-12 rounded-xl bg-muted pr-12 pl-9 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label="Очистить запрос"
            className="absolute right-1 size-11 text-muted-foreground"
            onClick={() => handleSelect('')}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      {!text && pendingSearches > 0 && (
        <p role="status" className="text-sm text-muted-foreground">
          Обновляем историю…
        </p>
      )}
      {!text && pendingSearches === 0 && (
        <SearchHistory initialItems={initialItems} onSelect={handleSelect} />
      )}
      {text && !currentResult && (
        <div role="status" className="flex items-center gap-3 rounded-lg border p-3">
          <span className="sr-only">Ищем пользователей…</span>
          <Skeleton
            aria-hidden="true"
            className="size-10 rounded-full motion-reduce:animate-none"
          />
          <Skeleton aria-hidden="true" className="h-4 w-32 motion-reduce:animate-none" />
        </div>
      )}
      {currentResult?.users === null && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border p-3">
          <p role="alert" className="flex-1 text-sm text-destructive">
            Не удалось выполнить поиск.
          </p>
          <Button type="button" variant="outline" className="min-h-11" onClick={handleRetry}>
            Повторить поиск
          </Button>
        </div>
      )}
      {currentResult?.users?.length === 0 && (
        <p
          role="status"
          className="rounded-lg border border-dashed px-3 py-5 text-center text-sm text-muted-foreground"
        >
          Ничего не найдено.
        </p>
      )}
      {currentResult?.users && currentResult.users.length > 0 && (
        <ul aria-label="Результаты поиска" className="divide-y rounded-xl border px-3">
          {currentResult.users.map((el) => (
            <li key={el.id}>
              <Link
                href={'/profile/' + el.username}
                className="flex min-w-0 items-center gap-3 rounded-md py-2 hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
              >
                <Avatar className="size-10">
                  {el.avatarId && (
                    <AvatarImage src={getMediaUrl(el.avatarId)} alt="" className="object-cover" />
                  )}
                  <AvatarFallback aria-hidden="true">
                    {el.username.slice(0, 1).toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 wrap-anywhere">
                  <p className="font-semibold">{el.username}</p>
                  <p className="text-sm text-muted-foreground">{el.fullName}</p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
