'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Heart, MessageCircle } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import type { Post, UpdatePostInput } from '@instagram/shared'
import MediaView from '@/features/media/MediaView'
import { getMediaUrl } from '@/features/media/media.api'
import { cn } from '@/lib/utils'
import { errorMessages } from '@/lib/error-messages'
import { updatePost } from './posts.api'
import PostMenu from './PostMenu'

interface PostCardProps {
  post: Post
  single: boolean
  isOwner?: boolean
}

export default function PostCard({ post, single, isOwner }: PostCardProps) {
  const router = useRouter()
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const [index, setIndex] = useState(0)
  const file = post.media[index]

  const handleSave = async (input: UpdatePostInput) => {
    if (!isOwner || saving) return

    setSaving(true)
    setError('')

    const code = await updatePost(post.id, input)
    setSaving(false)

    if (code) return setError(errorMessages[code])
    router.refresh()
  }

  return (
    <Card
      role="article"
      className="min-w-0 gap-3 rounded-none border-b bg-background pt-0 pb-6 text-foreground ring-0"
    >
      {/* Автор */}
      <CardHeader className="flex items-center gap-3 px-3 md:px-0">
        <Avatar className="size-9">
          {post.author.avatarId && <AvatarImage src={getMediaUrl(post.author.avatarId)} alt="" />}
          <AvatarFallback>{post.author.username.slice(0, 1).toUpperCase()}</AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{post.author.username}</p>
          <time className="text-xs text-muted-foreground">
            {new Date(post.createdAt).toLocaleString('ru-RU')}
          </time>
        </div>
        {isOwner && <PostMenu post={post} saving={saving} onSave={handleSave} />}
        {!single && (
          <Button asChild variant="ghost" className="h-11 md:h-9">
            <Link href={'/p/' + post.id}>Открыть пост</Link>
          </Button>
        )}
      </CardHeader>
      {saving && (
        <p role="status" className="px-3 text-sm md:px-0">
          Сохранение…
        </p>
      )}
      {error && (
        <p role="alert" className="px-3 text-sm text-destructive md:px-0">
          {error}
        </p>
      )}

      {/* Медиа */}
      <CardContent className="relative flex aspect-square items-center justify-center overflow-hidden bg-muted px-0 md:rounded-xl">
        <MediaView
          mediaId={file.mediaId}
          kind={file.kind}
          alt={post.caption || 'Публикация ' + post.author.username}
        />
        {post.media.length > 1 && (
          <Badge
            variant="outline"
            className="absolute top-3 right-3 h-6 border-0 bg-background/90 px-3"
          >
            {index + 1} / {post.media.length}
          </Badge>
        )}
        {index > 0 && (
          <Button
            variant="outline"
            size="icon"
            className="absolute left-2 size-11 rounded-full bg-background/90 md:size-9"
            aria-label="Предыдущий файл"
            onClick={() => setIndex(index - 1)}
          >
            <ChevronLeft className="size-6" />
          </Button>
        )}
        {index < post.media.length - 1 && (
          <Button
            variant="outline"
            size="icon"
            className="absolute right-2 size-11 rounded-full bg-background/90 md:size-9"
            aria-label="Следующий файл"
            onClick={() => setIndex(index + 1)}
          >
            <ChevronRight className="size-6" />
          </Button>
        )}
      </CardContent>
      {/* Счётчики */}
      <div className="flex items-center gap-4 px-3 md:px-0">
        <div className="flex items-center gap-2">
          <Heart aria-hidden="true" className={cn('size-6', post.liked && 'fill-like text-like')} />
          {post.likeCount !== null && (
            <Badge variant="outline" className="border-0 px-0 text-sm font-semibold">
              <span className="sr-only">Отметки «Нравится»</span>
              {post.likeCount}
            </Badge>
          )}
        </div>
        {!post.commentsDisabled && (
          <div className="flex items-center gap-2">
            <MessageCircle aria-hidden="true" className="size-6" />
            <Badge variant="outline" className="border-0 px-0 text-sm font-semibold">
              <span className="sr-only">Комментарии</span>
              {post.commentCount}
            </Badge>
          </div>
        )}
      </div>

      {/* Описание */}
      {post.caption && (
        <p className="px-3 text-sm whitespace-pre-wrap break-words md:px-0">{post.caption}</p>
      )}
    </Card>
  )
}
