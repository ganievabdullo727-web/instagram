'use client'

import { Heart } from 'lucide-react'
import type { Post } from '@instagram/shared'
import { Skeleton } from '@/components/ui/skeleton'
import { useText } from '@/features/preferences/PreferencesProvider'
import { cn } from '@/lib/utils'
import PostCarousel from './PostCarousel'

interface PostMediaProps {
  post: Post
  single: boolean
  ready: boolean
  showHeart: boolean
  onLike: () => void
  onHeartEnd: () => void
}

// Файлҳои пост. Ду бор зер кардан — лайк бо дили калон.
export default function PostMedia({
  post,
  single,
  ready,
  showHeart,
  onLike,
  onHeartEnd,
}: PostMediaProps) {
  const { t } = useText()

  return (
    <>
      {ready ? (
        <PostCarousel
          media={post.media}
          alt={post.caption || t('Публикация {name}', { name: post.author.username })}
          onDoubleLike={post.archived ? undefined : onLike}
          inFeed={!single}
        />
      ) : (
        <Skeleton className={cn('w-full rounded-none', single ? 'aspect-square' : 'aspect-4/5')} />
      )}
      {showHeart && (
        <Heart
          aria-hidden="true"
          onAnimationEnd={onHeartEnd}
          className="pointer-events-none absolute inset-0 m-auto size-24 animate-in fill-like text-like zoom-in duration-500"
        />
      )}
    </>
  )
}
