'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Clapperboard, Grid3x3 } from 'lucide-react'
import type { UserCard } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getSharedPost, getSharedReel, getSharedStory } from './shared.api'
import SharedCard from './SharedCard'

interface SharedContentProps {
  type: 'POST' | 'REEL' | 'STORY'
  id: string
}

export type SharedItem = {
  author: UserCard
  mediaId?: string
  mediaKind: string
  caption: string
  href: string
}

// Пост, Reel ё Story-ро мегирем. Дастрасиро сервер месанҷад.
async function loadItem(type: SharedContentProps['type'], id: string) {
  if (type === 'POST') {
    const post = await getSharedPost(id)
    if (typeof post === 'string') return post
    const { author, caption } = post
    const cover = post.media[0]
    const media = { mediaId: cover?.mediaId, mediaKind: cover?.kind ?? 'IMAGE' }
    return { author, caption, ...media, href: '/p/' + id }
  }
  if (type === 'REEL') {
    const reel = await getSharedReel(id)
    if (typeof reel === 'string') return reel
    const { author, caption, mediaId } = reel
    return { author, caption, mediaId, mediaKind: 'VIDEO', href: '/reels/' + id }
  }
  const story = await getSharedStory(id)
  if (typeof story === 'string') return story
  const { author, mediaId, mediaKind } = story
  return { author, caption: '', mediaId, mediaKind, href: '/stories/' + author.username }
}

const texts = {
  POST: { name: 'Публикация', label: 'Публикация {name}', gone: 'Публикация недоступна.' },
  REEL: { name: 'Видео Reels', label: 'Reels от {name}', gone: 'Видео недоступно.' },
  STORY: { name: 'История', label: 'История {name}', gone: 'История больше недоступна.' },
}

export default function SharedContent({ type, id }: SharedContentProps) {
  const { t } = useText()
  // Сатр — рамзи хато, null — ҳоло мехонем.
  const [item, setItem] = useState<SharedItem | string | null>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      const result = await loadItem(type, id)
      if (active) setItem(result)
    }
    void load()
    return () => {
      active = false
    }
  }, [type, id])

  // Story бе автор линк надорад, барои ҳамин ҳар хатояш «дастрас нест» аст.
  if (item === 'NOT_FOUND' || (type === 'STORY' && typeof item === 'string')) {
    return (
      <p role="status" className="rounded-2xl border px-3 py-2 text-muted-foreground">
        {t(texts[type].gone)}
      </p>
    )
  }
  if (item && typeof item !== 'string') {
    return <SharedCard item={item} label={t(texts[type].label, { name: item.author.username })} />
  }
  if (type === 'STORY') return <p role="status">{t('Загрузка…')}</p>
  // Хатои муваққатӣ: линк мемонад, саҳифа худаш дастрасиро месанҷад.
  return (
    <Button variant="outline" className="h-11 rounded-2xl" asChild>
      <Link href={(type === 'POST' ? '/p/' : '/reels/') + id}>
        {type === 'POST' ? <Grid3x3 /> : <Clapperboard />} {t(texts[type].name)}
      </Link>
    </Button>
  )
}
