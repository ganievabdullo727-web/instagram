'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Grid3x3, Clapperboard, Image as ImageIcon } from 'lucide-react'
import type { GridPage } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import GridThumb from '@/features/interface/GridThumb'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getProfilePostsPage, getProfileReelsPage } from './profile.api'

interface ProfileTabsProps {
  username: string
  tab: 'posts' | 'reels'
  initialPage: GridPage | null
}

export default function ProfileTabs({ username, tab, initialPage }: ProfileTabsProps) {
  const { t } = useText()
  const router = useRouter()
  const [items, setItems] = useState(initialPage?.items ?? [])
  const [cursor, setCursor] = useState(initialPage?.nextCursor)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(initialPage ? '' : 'Не удалось загрузить материалы.')
  const reels = tab === 'reels'

  const handleTab = (value: string) => {
    router.replace('/profile/' + username + (value === 'reels' ? '?tab=reels' : ''), {
      scroll: false,
    })
  }

  const handleLoadMore = async () => {
    setSaving(true)
    const page = reels
      ? await getProfileReelsPage(username, cursor ?? undefined)
      : await getProfilePostsPage(username, cursor ?? undefined)
    setSaving(false)
    if (!page) return setError('Не удалось загрузить материалы.')
    setError('')
    setItems((prev) => [
      ...prev,
      ...page.items.filter((el) => prev.find((item) => item.id === el.id) === undefined),
    ])
    setCursor(page.nextCursor)
  }
  return (
    <Tabs value={tab} onValueChange={handleTab} className="gap-0">
      {/* Вкладкаҳо */}
      <TabsList
        variant="line"
        aria-label={t('Материалы профиля')}
        className="w-full border-b group-data-horizontal/tabs:h-13"
      >
        <TabsTrigger value="posts" aria-label={t('Публикации')} className="md:max-w-40">
          <Grid3x3 className="size-6" />
        </TabsTrigger>
        <TabsTrigger value="reels" aria-label="Reels" className="md:max-w-40">
          <Clapperboard className="size-6" />
        </TabsTrigger>
      </TabsList>
      {/* Пост ва Reels */}
      <TabsContent value={tab} className="flex flex-col gap-3">
        {items.length > 0 && (
          <div className="grid grid-cols-3 gap-1">
            {items.map((el) => (
              <Link
                key={el.id}
                href={(reels ? '/reels/' : '/p/') + el.id}
                aria-label={t(reels ? 'Reel' : 'Публикация')}
                className="relative aspect-square overflow-hidden bg-muted hover:opacity-80 focus-visible:z-10 focus-visible:ring-2 focus-visible:ring-ring"
              >
                <GridThumb item={el} />
              </Link>
            ))}
          </div>
        )}
        {items.length === 0 && !error && (
          <div className="flex flex-col items-center gap-4 py-12">
            {reels ? (
              <Clapperboard className="size-16 rounded-full border p-4" />
            ) : (
              <ImageIcon className="size-16 rounded-full border p-4" />
            )}
            <p className="text-xl font-bold">
              {t(reels ? 'Пока нет Reels.' : 'Пока нет публикаций.')}
            </p>
          </div>
        )}
        {error && (
          <p role="alert" className="pt-5 text-center text-destructive">
            {t(error)}
          </p>
        )}
        {(cursor || error) && (
          <Button
            variant="ghost"
            className="min-h-11"
            type="button"
            disabled={saving}
            onClick={handleLoadMore}
          >
            {t(error ? 'Повторить' : 'Показать ещё')}
          </Button>
        )}
      </TabsContent>
    </Tabs>
  )
}
