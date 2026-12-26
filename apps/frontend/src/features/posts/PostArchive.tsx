'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Archive } from 'lucide-react'
import type { GridPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import GridThumb from '@/features/interface/GridThumb'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { getPostArchivePage } from './posts.api'

interface PostArchiveProps {
  initialPage: GridPage | null
}

export default function PostArchive({ initialPage }: PostArchiveProps) {
  const { t } = useText()
  const router = useRouter()
  const initial = {
    source: initialPage,
    items: initialPage?.items ?? [],
    cursor: initialPage?.nextCursor,
    error: !initialPage,
  }
  const [loaded, setLoaded] = useState(initial)
  const [saving, setSaving] = useState(false)
  if (loaded.source !== initialPage) setLoaded(initial)
  const { items, cursor, error } = loaded

  const handleLoadMore = async () => {
    if (saving) return
    setSaving(true)
    const page = await getPostArchivePage(cursor ?? undefined)
    setSaving(false)
    if (!page) return setLoaded({ source: initialPage, items, cursor, error: true })
    const added = page.items.filter((el) => !items.find((item) => item.id === el.id))
    setLoaded({
      source: initialPage,
      items: [...items, ...added],
      cursor: page.nextCursor,
      error: false,
    })
  }

  return (
    <Tabs
      value="posts"
      onValueChange={(value) => {
        if (value === 'stories') router.push('/archive/stories')
      }}
    >
      {/* Разделы архива */}
      <TabsList variant="line" className="h-11 w-full border-b">
        <TabsTrigger value="posts" className="md:max-w-40">
          {t('Публикации')}
        </TabsTrigger>
        <TabsTrigger value="stories" className="md:max-w-40">
          {t('Истории')}
        </TabsTrigger>
      </TabsList>
      <TabsContent value="posts" className="flex flex-col gap-3">
        {/* Обложки публикаций */}
        <div className="grid grid-cols-3 gap-1">
          {items.map((el) => (
            <Link
              key={el.id}
              href={'/p/' + el.id}
              aria-label={t('Публикация')}
              className="relative aspect-square overflow-hidden bg-muted hover:opacity-80 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GridThumb item={el} />
            </Link>
          ))}
        </div>
        {/* Состояние списка */}
        {items.length === 0 && !error && !saving && (
          <div className="flex flex-col items-center gap-4 py-12">
            <Archive className="size-12" aria-hidden />
            <p>{t('В архиве пока нет публикаций.')}</p>
          </div>
        )}
        {error && (
          <p role="alert" className="text-center text-destructive">
            {t(errorMessages.SERVER_ERROR)}
          </p>
        )}
        {(cursor || error) && (
          <Button
            type="button"
            variant="ghost"
            className="h-11"
            disabled={saving}
            onClick={handleLoadMore}
          >
            {saving && t('Загрузка…')}
            {!saving && t(error ? 'Повторить' : 'Показать ещё')}
          </Button>
        )}
      </TabsContent>
    </Tabs>
  )
}
