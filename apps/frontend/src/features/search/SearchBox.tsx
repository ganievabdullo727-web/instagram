'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { SearchHistoryItem, UserCard } from '@instagram/shared'
import { Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useText } from '@/features/preferences/PreferencesProvider'
import SearchTags from '@/features/tags/SearchTags'
import SearchHistory from './SearchHistory'
import SearchResults from './SearchResults'
import { searchUsers } from './search.api'

interface SearchResult {
  query: string
  users: UserCard[] | null
}

interface SearchBoxProps {
  initialHistory?: SearchHistoryItem[] | null
}

export default function SearchBox({ initialHistory }: SearchBoxProps) {
  const { t } = useText()
  const input = useRef<HTMLInputElement>(null)
  const [initialItems, setInitialItems] = useState(initialHistory)
  const [query, setQuery] = useState('')
  const [result, setResult] = useState<SearchResult | null>(null)
  const [attempt, setAttempt] = useState(0)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const text = query.trim()
  // «#...» — ҷустуҷӯи хештег, на одам.
  const isTag = text.startsWith('#')
  const currentResult = result?.query === text ? result : null

  useEffect(() => {
    if (!text || isTag) return

    let active = true
    const timer = setTimeout(async () => {
      const users = await searchUsers(text, 'preview')
      if (active) setResult({ query: text, users })
    }, 300)

    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [text, isTag, attempt])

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

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!text || isTag || saving) return
    setSaving(true)
    setSaveFailed(false)
    const users = await searchUsers(text, 'submit')
    setSaveFailed(users === null)
    setSaving(false)
  }

  const handleRetry = () => {
    setResult(null)
    setAttempt((previous) => previous + 1)
    input.current?.focus()
  }

  return (
    <section role="search" aria-label={t('Поиск по аккаунтам')} className="grid min-w-0 gap-4">
      <form className="relative flex items-center" onSubmit={handleSubmit}>
        <Label htmlFor="search-users" className="sr-only">
          {t('Поиск пользователей')}
        </Label>
        <Button
          type="submit"
          variant="ghost"
          size="icon"
          aria-label={t('Найти')}
          disabled={!text || saving}
          className="absolute left-1 size-11 text-muted-foreground"
        >
          <Search aria-hidden="true" />
        </Button>
        <Input
          ref={input}
          type="search"
          id="search-users"
          aria-invalid={currentResult?.users === null}
          placeholder={t('Имя или #хештег')}
          autoComplete="off"
          enterKeyHint="search"
          maxLength={100}
          value={query}
          onChange={(event) => handleChange(event.currentTarget.value)}
          className="h-12 rounded-xl bg-muted pr-12 pl-12 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            aria-label={t('Очистить запрос')}
            className="absolute right-1 size-11 text-muted-foreground"
            onClick={() => handleSelect('')}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </form>
      {saveFailed && (
        <p role="alert" className="text-sm text-destructive">
          {t('Не удалось сохранить запрос в историю.')}
        </p>
      )}
      {!text && saving && (
        <p role="status" className="text-sm text-muted-foreground">
          {t('Обновляем историю…')}
        </p>
      )}
      {!text && !saving && <SearchHistory initialItems={initialItems} onSelect={handleSelect} />}
      {text && !isTag && (
        <SearchResults
          users={currentResult?.users}
          loading={!currentResult}
          onRetry={handleRetry}
        />
      )}
      {isTag && <SearchTags key={text} query={text.slice(1)} />}
    </section>
  )
}
