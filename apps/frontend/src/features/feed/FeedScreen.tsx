import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Plus } from 'lucide-react'
import { getCurrentUser } from '@/features/account/account.server'
import { getStoryAuthors } from '@/features/stories-reels/stories-reels.server'
import StoryAvatar from '@/features/stories-reels/StoryAvatar'
import { errorMessages } from '@/lib/error-messages'
import { cn } from '@/lib/utils'
import { getFeed } from './feed.server'
import FeedList from './FeedList'

export default async function FeedScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const authors = await getStoryAuthors()
  const feed = await getFeed()
  const own = authors?.find((el) => el.user.id === user.id)
  return (
    <>
      <section
        aria-label="Истории"
        className="flex gap-3 overflow-x-auto px-2 py-4 text-center text-xs"
      >
        <Link
          href="/create/story"
          className="grid w-18 shrink-0 grid-cols-1 justify-items-center gap-1"
        >
          {own ? (
            <span className="grid size-17 place-items-center rounded-full bg-muted">
              <Plus className="size-7" />
            </span>
          ) : (
            <span className="relative p-1">
              <StoryAvatar user={user} large />
              <Plus className="absolute right-0 bottom-0 size-6 rounded-full border-2 border-background bg-primary text-primary-foreground" />
            </span>
          )}
          Добавить
        </Link>
        {authors?.map((el) => (
          <Link
            key={el.user.id}
            href={'/stories/' + el.user.username}
            aria-label={(el.hasUnseen ? 'Новая история ' : 'Просмотрено ') + el.user.username}
            className="grid w-18 shrink-0 grid-cols-1 justify-items-center gap-1"
          >
            <span
              className={cn(
                'rounded-full p-0.5',
                el.hasUnseen
                  ? 'bg-linear-to-tr from-primary via-like to-destructive'
                  : 'bg-muted-foreground',
              )}
            >
              <StoryAvatar user={el.user} large />
            </span>
            <span className="w-full truncate">
              {el.user.id === user.id ? 'Ваша история' : el.user.username}
            </span>
          </Link>
        ))}
        {!authors && (
          <p role="alert" className="self-center text-destructive">
            {errorMessages.SERVER_ERROR}
          </p>
        )}
      </section>
      <FeedList key={user.id} initialPage={feed} userId={user.id} />
    </>
  )
}
