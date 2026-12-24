'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { ChevronLeft, ChevronRight, Heart, MessageCircle, Send } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import type { Post, UpdatePostInput } from '@instagram/shared'
import MediaView from '@/features/media/MediaView'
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
  const carousel = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [sharing, setSharing] = useState(false)
  const [settings, setSettings] = useState<UpdatePostInput>({})
  const commentsDisabled = settings.commentsDisabled ?? post.commentsDisabled

  const handleSave = async (input: UpdatePostInput) => {
    const code = await updatePost(post.id, input)
    if (code) return code

    setSettings((prev) => ({ ...prev, ...input }))
    router.refresh()
  }

  const handleCarousel = (element: HTMLDivElement | null) => {
    carousel.current = element
    // Фото может загрузиться до того, как React подключит обработчик MediaView.
    if (element && !ready) setReady(true)
  }

  const handleMove = (index: number) => {
    const list = carousel.current
    if (list) list.scrollLeft = index * list.clientWidth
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
          <time dateTime={post.createdAt} className="text-xs text-muted-foreground">
            {new Date(post.createdAt).toLocaleString('ru-RU', { timeZone: 'Asia/Dushanbe' })}
          </time>
        </div>
        {isOwner && (
          <PostMenu
            post={{ ...post, ...settings }}
            onSave={handleSave}
            onShare={() => setSharing(true)}
          />
        )}
        {!single && (
          <Button asChild variant="ghost" className="h-11 md:h-9">
            <Link href={'/p/' + post.id}>Открыть пост</Link>
          </Button>
        )}
      </CardHeader>
      {/* Медиа */}
      <CardContent className="min-w-0 bg-muted px-0 md:rounded-xl">
        <div
          ref={handleCarousel}
          role="group"
          aria-label="Файлы публикации"
          className="flex snap-x snap-mandatory overflow-x-auto"
        >
          {post.media.map((file, index) => (
            <div
              key={file.mediaId}
              className="relative grid aspect-square w-full shrink-0 snap-center items-center overflow-hidden"
            >
              {ready ? (
                <MediaView
                  mediaId={file.mediaId}
                  kind={file.kind}
                  alt={post.caption || 'Публикация ' + post.author.username}
                />
              ) : (
                <Skeleton className="size-full rounded-none" />
              )}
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
                  type="button"
                  variant="outline"
                  size="icon"
                  className="absolute left-2 size-11 rounded-full bg-background/90 md:size-9"
                  aria-label="Предыдущий файл"
                  onClick={() => handleMove(index - 1)}
                >
                  <ChevronLeft className="size-6" />
                </Button>
              )}
              {index < post.media.length - 1 && (
                <Button
                  type="button"
                  variant="outline"
                  size="icon"
                  className="absolute right-2 size-11 rounded-full bg-background/90 md:size-9"
                  aria-label="Следующий файл"
                  onClick={() => handleMove(index + 1)}
                >
                  <ChevronRight className="size-6" />
                </Button>
              )}
            </div>
          ))}
        </div>
      </CardContent>
      {/* Счётчики и отправка публикации */}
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
          onClick={() => setSharing(true)}
        >
          <Send className="size-6" />
        </Button>
      </div>
      {sharing && <DialogSharePost postId={post.id} onClose={() => setSharing(false)} />}

      {/* Описание */}
      {post.caption && (
        <p className="px-3 text-sm whitespace-pre-wrap break-words md:px-0">{post.caption}</p>
      )}
    </Card>
  )
}
