'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Hash } from 'lucide-react'
import type { TagCard } from '@instagram/shared'
import { useText } from '@/features/preferences/PreferencesProvider'
import { searchTags } from './tags.api'

interface SearchTagsProps {
  // Матни баъди аломати #.
  query: string
}

// Рӯйхати хештегҳо, вақте дар ҷустуҷӯ «#...» менависанд.
export default function SearchTags({ query }: SearchTagsProps) {
  const { t } = useText()
  const [items, setItems] = useState<TagCard[] | null>()

  useEffect(() => {
    if (!query) return
    let active = true
    const load = async () => {
      const tags = await searchTags(query)
      if (active) setItems(tags)
    }
    const timer = setTimeout(load, 300)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [query])

  if (!query)
    return <p className="text-sm text-muted-foreground">{t('Введите хештег, например #горы.')}</p>
  if (items === undefined) return <p role="status">{t('Загрузка…')}</p>
  if (items === null)
    return (
      <p role="alert" className="text-destructive">
        {t('Не удалось выполнить поиск.')}
      </p>
    )
  if (items.length === 0) return <p role="status">{t('Ничего не найдено.')}</p>

  return (
    <ul aria-label={t('Хештеги')} className="divide-y rounded-xl border px-3">
      {items.map((el) => (
        <li key={el.tag}>
          <Link
            href={'/tags/' + encodeURIComponent(el.tag)}
            className="flex items-center gap-3 py-2 hover:bg-accent"
          >
            <Hash aria-hidden="true" className="size-10 rounded-full border p-2.5" />
            <span className="min-w-0 wrap-anywhere">
              <span className="block font-semibold">#{el.tag}</span>
              <span className="block text-sm text-muted-foreground tabular-nums">
                {t('Публикаций: {count}', { count: el.count })}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
