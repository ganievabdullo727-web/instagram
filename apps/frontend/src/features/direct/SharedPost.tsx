'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { Grid3x3 } from 'lucide-react'
import type { ErrorCode, Post } from '@instagram/shared'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Button } from '@/components/ui/button'
import { getMediaUrl } from '@/features/media/media.api'
import { useText } from '@/features/preferences/PreferencesProvider'
import { getSharedPost } from './direct.api'

interface SharedPostProps {
  postId: string
}

export default function SharedPost({ postId }: SharedPostProps) {
  const { t } = useText()
  const [post, setPost] = useState<Post | ErrorCode | null>(null)

  useEffect(() => {
    let active = true
    const load = async () => {
      const result = await getSharedPost(postId)
      if (active) setPost(result)
    }
    void load()
    return () => {
      active = false
    }
  }, [postId])

  if (post === 'NOT_FOUND') {
    return (
      <p role="status" className="rounded-2xl border px-3 py-2 text-muted-foreground">
        {t('Публикация недоступна.')}
      </p>
    )
  }
  // Пост ещё загружается или временная ошибка: остаётся ссылка, доступ проверит сама страница.
  if (!post || typeof post === 'string') {
    return (
      <Button variant="outline" className="h-11 rounded-2xl" asChild>
        <Link href={'/p/' + postId}>
          <Grid3x3 /> {t('Публикация')}
        </Link>
      </Button>
    )
  }

  const { author, caption } = post
  const cover = post.media[0]
  return (
    <Link
      href={'/p/' + postId}
      aria-label={t('Публикация {name}', { name: author.username })}
      className="block w-60 max-w-full overflow-hidden rounded-2xl border bg-secondary text-secondary-foreground"
    >
      {/* Автор */}
      <span className="flex items-center gap-2 p-3">
        <Avatar>
          {author.avatarId && <AvatarImage src={getMediaUrl(author.avatarId)} alt="" />}
          <AvatarFallback>{author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <span className="min-w-0 truncate font-semibold">{author.username}</span>
      </span>
      {/* Обложка */}
      {cover?.kind === 'IMAGE' && (
        <picture>
          <img
            src={getMediaUrl(cover.mediaId)}
            alt=""
            className="aspect-square w-full bg-muted object-cover"
          />
        </picture>
      )}
      {cover?.kind === 'VIDEO' && (
        <video
          src={getMediaUrl(cover.mediaId)}
          aria-hidden
          muted
          playsInline
          preload="metadata"
          className="aspect-square w-full bg-muted object-cover"
        />
      )}
      {/* Подпись */}
      {caption && <span className="block truncate p-3 text-sm">{caption}</span>}
    </Link>
  )
}
