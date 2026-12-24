import FollowButton from '@/features/access/FollowButton'
import CopyProfileLink from './CopyProfileLink'
import Link from 'next/link'
import type { Profile } from '@instagram/shared'
import { Bookmark, Settings } from 'lucide-react'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface ProfileHeaderProps {
  tab: string
  profile: Profile
}

export default function ProfileHeader({ profile, tab }: ProfileHeaderProps) {
  const path = '/profile/' + profile.username
  const counts = [
    { id: 'posts', label: 'публикации', count: profile.postCount },
    { id: 'followers', label: 'подписчики', count: profile.followerCount },
    { id: 'following', label: 'подписки', count: profile.followingCount },
  ]
  return (
    <header className="mx-auto grid max-w-[650px] grid-cols-[auto_1fr] items-center gap-x-4 gap-y-2 px-4 py-5 md:gap-x-7 md:py-10">
      {/* Аватар и имя */}
      <Avatar className="row-span-2 size-18 md:row-span-3 md:size-36">
        {profile.avatarId && <AvatarImage src={'/api/media/' + profile.avatarId} alt="" />}
        <AvatarFallback className="text-2xl">
          {profile.username.slice(0, 1).toUpperCase()}
        </AvatarFallback>
      </Avatar>
      <div className="flex min-w-0 flex-wrap items-center gap-1">
        <h1 className="min-w-0 text-base font-bold wrap-anywhere md:text-2xl">
          {profile.username}
        </h1>
        <CopyProfileLink username={profile.username} />
        {profile.isOwner && (
          <Button
            variant="ghost"
            size="icon"
            className="hidden shrink-0 md:inline-flex md:size-9"
            asChild
          >
            <Link href="/settings" aria-label="Настройки профиля">
              <Settings className="size-6" />
            </Link>
          </Button>
        )}
      </div>
      {/* Счётчики */}
      <div className="flex min-w-0 gap-2 md:gap-5">
        {counts.map((el) => {
          const content = (
            <>
              <Badge variant="outline" className="border-0 px-0 text-sm font-semibold">
                {el.count}
              </Badge>{' '}
              {el.label}
            </>
          )
          const className =
            'flex min-h-11 min-w-0 flex-1 flex-col items-start justify-center text-xs wrap-anywhere md:flex-none md:flex-row md:items-center md:gap-1 md:text-sm'
          if (el.id === 'posts' || !profile.canSeeContent)
            return (
              <span key={el.id} className={className}>
                {content}
              </span>
            )
          return (
            <Link
              key={el.id}
              href={path + '/' + el.id + (tab === 'reels' ? '?tab=reels' : '')}
              className={className}
            >
              {content}
            </Link>
          )
        })}
      </div>
      {/* Описание */}
      <div className="col-span-2 min-w-0 wrap-anywhere md:col-span-1">
        <p className="font-semibold">{profile.fullName}</p>
        {profile.bio && <p className="whitespace-pre-line">{profile.bio}</p>}
        {profile.canSeeContent && profile.website && (
          <a href={profile.website} className="font-semibold hover:underline">
            {profile.website}
          </a>
        )}
      </div>
      {/* Действия владельца */}
      {profile.isOwner && (
        <div className="col-span-2 flex gap-2 pt-3">
          <Button
            variant="secondary"
            className="min-h-11 flex-1 font-semibold whitespace-normal"
            asChild
          >
            <Link href="/settings/profile">Редактировать профиль</Link>
          </Button>
          <Button
            variant="secondary"
            className="min-h-11 flex-1 font-semibold whitespace-normal"
            asChild
          >
            <Link href="/archive">Посмотреть архив</Link>
          </Button>
          <Button variant="secondary" size="icon" className="size-11 shrink-0" asChild>
            <Link href="/saved" aria-label="Сохранённое">
              <Bookmark className="size-5" />
            </Link>
          </Button>
        </div>
      )}
      {profile.isOwner && profile.isPrivate && (
        <Button asChild variant="ghost" className="col-span-2 min-h-11">
          <Link href="/follow-requests">Запросы на подписку</Link>
        </Button>
      )}
      {/* Подписка */}
      {!profile.isOwner && (
        <div className="col-span-2 pt-3">
          <FollowButton
            userId={profile.id}
            username={profile.username}
            followState={profile.followState}
            followsMe={profile.followsMe}
          />
        </div>
      )}
    </header>
  )
}
