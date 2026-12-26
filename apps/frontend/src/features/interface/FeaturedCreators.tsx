import { ArrowUpRight } from 'lucide-react'
import Link from 'next/link'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { getMediaUrl } from '@/features/media/media.api'
import { getText } from '@/features/preferences/preferences.server'
import { Button } from '@/components/ui/button'
import { getServerApi } from '@/lib/server-api'
import type { UserCard } from '@instagram/shared'

export default async function FeaturedCreators() {
  const t = await getText()
  const serverApi = await getServerApi()
  let creators: UserCard[] | null = null
  try {
    const { data } = await serverApi.get<{ items: UserCard[] }>('/preview/recommendations')
    creators = data.items
  } catch {
    // Лента остаётся доступна, если рекомендации не загрузились.
  }

  return (
    <section
      aria-labelledby="featured-creators-title"
      className="hidden rounded-2xl border bg-card p-3 text-card-foreground lg:block"
    >
      <h2 id="featured-creators-title" className="px-2 pt-1 pb-2 font-semibold">
        {t('Рекомендации')}
      </h2>
      {creators === null && (
        <p role="status" className="px-2 text-sm text-muted-foreground">
          {t('Не удалось загрузить рекомендации.')}
        </p>
      )}
      {creators?.length === 0 && (
        <p className="px-2 text-sm text-muted-foreground">{t('Новых рекомендаций пока нет.')}</p>
      )}
      <ul className="grid gap-1">
        {creators?.map(({ username, fullName, avatarId }) => (
          <li key={username}>
            <Link
              href={`/profile/${username}`}
              className="flex min-h-12 items-center gap-2 rounded-lg px-2 py-1 hover:bg-accent"
            >
              <Avatar className="size-9">
                {avatarId && <AvatarImage src={getMediaUrl(avatarId)} alt="" />}
                <AvatarFallback>{username.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{fullName || username}</span>
                <span className="block truncate text-xs text-muted-foreground">@{username}</span>
              </span>
              <ArrowUpRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ul>
      <Button asChild variant="ghost" className="mt-2 w-full justify-start px-2">
        <Link href="/explore">{t('Интересное')}</Link>
      </Button>
    </section>
  )
}
