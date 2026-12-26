'use client'

import Link from 'next/link'
import { ArrowUpRight } from 'lucide-react'
import type { Post } from '@instagram/shared'
import { Button } from '@/components/ui/button'
import UserAvatar from '@/features/interface/UserAvatar'
import { useText } from '@/features/preferences/PreferencesProvider'

interface PostHeaderProps {
  post: Post
  single: boolean
  // Санаро танҳо дар браузер нишон медиҳем: соати сервер дигар аст.
  ready: boolean
}

export default function PostHeader({ post, single, ready }: PostHeaderProps) {
  const { t } = useText()
  const { author } = post

  return (
    <>
      <UserAvatar user={author} />
      <div className="min-w-0 flex-1">
        <Link
          href={'/profile/' + author.username}
          className="block w-fit max-w-full truncate text-sm font-semibold hover:underline"
        >
          {author.username}
        </Link>
        <time dateTime={post.createdAt} className="text-xs text-muted-foreground">
          {ready &&
            new Date(post.createdAt).toLocaleString(document.documentElement.lang || undefined)}
        </time>
      </div>
      {!single && (
        <Button asChild size="icon" variant="ghost" className="order-last size-11 md:size-9">
          <Link href={'/p/' + post.id} aria-label={t('Открыть пост')}>
            <ArrowUpRight aria-hidden="true" className="size-5" />
          </Link>
        </Button>
      )}
    </>
  )
}
