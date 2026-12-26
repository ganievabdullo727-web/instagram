'use client'

import Link from 'next/link'
import { ChevronLeft, SquarePlus, Image as ImageIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useText } from '@/features/preferences/PreferencesProvider'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import type { CommentPage, Post } from '@instagram/shared'
import PostCard from './PostCard'

interface PostListProps {
  posts: Post[] | null
  single?: boolean
  userId?: string
  initialComments?: CommentPage | null
}

export default function PostList({
  posts,
  single = false,
  userId,
  initialComments,
}: PostListProps) {
  const { t } = useText()
  const archived = single && posts?.[0]?.archived
  return (
    <main
      className={cn(
        'mx-auto flex w-full flex-col gap-6 pb-12',
        single ? 'max-w-[1000px] md:px-6' : 'max-w-[470px]',
      )}
    >
      {single && <h1 className="sr-only">{t('Публикация')}</h1>}
      {/* Навигация */}
      <header className="flex items-center justify-between gap-2 border-b px-3 py-4 sm:px-0">
        {single ? (
          <Button asChild variant="ghost" className="h-11 md:h-9">
            <Link href={archived ? '/archive' : '/'}>
              <ChevronLeft />
              {t(archived ? 'Архив публикаций' : 'Лента')}
            </Link>
          </Button>
        ) : (
          <h1 className="text-xl font-semibold">{t('Лента')}</h1>
        )}
        <Button asChild className="h-11 md:h-9">
          <Link href="/create">
            <SquarePlus />
            {t('Создать')}
          </Link>
        </Button>
      </header>
      {!posts && (
        <p role="alert" className="px-3 text-destructive">
          {t(errorMessages.SERVER_ERROR)}
        </p>
      )}
      {posts?.length === 0 && (
        <section className="flex flex-col items-center gap-4 py-16">
          <ImageIcon aria-hidden="true" className="size-12" strokeWidth={1.2} />
          <h2>{t('Пока нет публикаций')}</h2>
        </section>
      )}
      {/* Публикации */}
      {posts?.map((el) => (
        <PostCard
          key={el.id}
          post={el}
          single={single}
          isOwner={el.author.id === userId}
          userId={userId}
          initialComments={initialComments}
        />
      ))}
    </main>
  )
}
