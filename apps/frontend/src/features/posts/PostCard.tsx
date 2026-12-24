'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Heart, MessageCircle, Send } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { Post, UpdatePostInput } from '@instagram/shared'
import PostCarousel from './PostCarousel'
import { getMediaUrl } from '@/features/media/media.api'
import { cn } from '@/lib/utils'
import { updatePost } from './posts.api'
import PostMenu from './PostMenu'
import DialogSharePost from './DialogSharePost'

interface PostCardProps {
  post: Post
  single: boolean
  isOwner?: boolean
}

export default function PostCard({ post, single, isOwner }: PostCardProps) {
  const router = useRouter()
  const [ready, setReady] = useState(false)
  const [sharing, setSharing] = useState<{ link?: string } | null>(null)
  const [settings, setSettings] = useState<UpdatePostInput>({})
  const commentsDisabled = settings.commentsDisabled ?? post.commentsDisabled

  const handleSave = async (input: UpdatePostInput) => {
    const code = await updatePost(post.id, input)
    if (code) return code

    setSettings((prev) => ({ ...prev, ...input }))
    router.refresh()
  }

  const handleReady = (element: HTMLDivElement | null) => {
    // Фото может загрузиться до того, как React подключит обработчик MediaView.
    if (element && !ready) setReady(true)
  }

  return (
    <Card
      role="article"
      className={cn(
        'min-w-0 gap-3 rounded-none border-b bg-background pt-0 pb-6 text-foreground ring-0',
        single &&
          'md:grid md:grid-cols-[minmax(0,1fr)_minmax(335px,40%)] md:grid-rows-[auto_1fr_auto] md:gap-0 md:rounded-lg md:border md:pb-0',
      )}
    >
      {/* Автор */}
      <CardHeader
        className={cn(
          'flex min-w-0 items-center gap-3 px-3',
          single ? 'md:col-start-2 md:row-start-1 md:border-b md:p-4' : 'md:px-0',
        )}
      >
        <Avatar className="size-9">
          {post.author.avatarId && <AvatarImage src={getMediaUrl(post.author.avatarId)} alt="" />}
          <AvatarFallback>{post.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{post.author.username}</p>
          <time dateTime={post.createdAt} className="text-xs text-muted-foreground">
            {ready &&
              new Date(post.createdAt).toLocaleString(document.documentElement.lang || undefined)}
          </time>
        </div>
        {isOwner && (
          <PostMenu
            post={{ ...post, ...settings }}
            onSave={handleSave}
            onShare={(link) => setSharing({ link })}
          />
        )}
        {!single && (
          <Button asChild variant="ghost" className="h-11 md:h-9">
            <Link href={'/p/' + post.id}>Открыть пост</Link>
          </Button>
        )}
      </CardHeader>
      {/* Медиа */}
      <CardContent
        ref={handleReady}
        className={cn(
          'min-w-0 bg-muted px-0',
          single
            ? 'md:col-start-1 md:row-span-3 md:row-start-1 md:flex md:flex-col md:justify-center md:border-r md:[&_img]:rounded-none'
            : 'md:rounded-xl',
        )}
      >
        {ready ? (
          <PostCarousel
            media={post.media}
            alt={post.caption || 'Публикация ' + post.author.username}
          />
        ) : (
          <Skeleton className="aspect-square w-full rounded-none" />
        )}
      </CardContent>
      {/* Счётчики и отправка публикации */}
      <div
        className={cn(
          'flex items-center gap-4 px-3',
          single ? 'md:col-start-2 md:row-start-3 md:border-t md:px-4 md:py-3' : 'md:px-0',
        )}
      >
        <div className="flex items-center gap-2">
          <Heart aria-hidden="true" className={cn('size-6', post.liked && 'fill-like text-like')} />
          {post.likeCount !== null && (
            <Badge variant="outline" className="border-0 px-0 text-sm font-semibold">
              <span className="sr-only">Отметки «Нравится»</span>
              {post.likeCount}
            </Badge>
          )}
        </div>
        {!commentsDisabled && (
          <div className="flex items-center gap-2">
            <MessageCircle aria-hidden="true" className="size-6" />
            <Badge variant="outline" className="border-0 px-0 text-sm font-semibold">
              <span className="sr-only">Комментарии</span>
              {post.commentCount}
            </Badge>
          </div>
        )}
        <Button
          type="button"
          aria-label="Поделиться"
          variant="ghost"
          size="icon"
          className="size-11 md:size-9"
          onClick={() => setSharing({})}
        >
          <Send className="size-6" />
        </Button>
      </div>
      {sharing && (
        <DialogSharePost
          postId={post.id}
          initialLink={sharing.link}
          onClose={() => setSharing(null)}
        />
      )}

      {/* Описание */}
      {post.caption && (
        <p
          className={cn(
            'min-w-0 px-3 text-sm whitespace-pre-wrap break-words',
            single
              ? 'md:col-start-2 md:row-start-2 md:max-h-[50dvh] md:overflow-y-auto md:p-4'
              : 'md:px-0',
          )}
        >
          {post.caption}
        </p>
      )}
    </Card>
  )
}
