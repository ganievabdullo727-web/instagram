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
    // Тавсияҳо наоянд ҳам, лента кор мекунад.
  }

  return (
    <section
      aria-labelledby="featured-creators-title"
      className="sticky top-6 hidden pt-4 text-sm lg:block"
    >
      <div className="flex items-center justify-between pb-2">
        <h2 id="featured-creators-title" className="px-2 font-semibold text-muted-foreground">
          {t('Рекомендации')}
        </h2>
        <Button asChild variant="ghost" size="sm">
          <Link href="/explore">{t('Интересное')}</Link>
        </Button>
      </div>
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
              className="flex min-h-14 items-center gap-3 rounded-lg px-2 py-1 hover:bg-accent"
            >
              <Avatar className="size-11">
                {avatarId && <AvatarImage src={getMediaUrl(avatarId)} alt="" />}
                <AvatarFallback>{username.slice(0, 1).toUpperCase()}</AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{username}</span>
                <span className="block truncate text-muted-foreground">{fullName}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
