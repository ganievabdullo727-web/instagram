import { getCurrentUser } from '@/features/account/account.server'
import { z } from 'zod'
import { notFound, redirect } from 'next/navigation'
import { Lock } from 'lucide-react'
import Link from 'next/link'
import { Button } from '@/components/ui/button'
import DialogFollowList from './DialogFollowList'
import ProfileTabs from './ProfileTabs'
import {
  getProfile,
  getProfilePosts,
  getProfileReels,
  getFollowers,
  getFollowing,
} from './profile.server'
import ProfileHeader from './ProfileHeader'
import ProfileHighlights from './ProfileHighlights'
import T from '@/features/preferences/T'

const usernameSchema = z
  .string()
  .regex(/^[a-zA-Z0-9._]{1,30}$/)
  .refine((name) => name !== '.' && name !== '..')

interface ProfileScreenProps {
  username: string
  list?: 'followers' | 'following'
  tab?: string
}

export default async function ProfileScreen({ username, list, tab }: ProfileScreenProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  if (!usernameSchema.safeParse(username).success) notFound()
  const profile = await getProfile(username)
  if (!profile) notFound()
  let people = null
  if (profile.canSeeContent && list)
    people =
      list === 'followers'
        ? await getFollowers(profile.username)
        : await getFollowing(profile.username)
  const activeTab = tab === 'reels' ? 'reels' : 'posts'
  let page = null
  if (profile.canSeeContent)
    page =
      activeTab === 'reels'
        ? await getProfileReels(profile.username)
        : await getProfilePosts(profile.username)
  return (
    <>
      {/* Сарлавҳа */}
      <ProfileHeader profile={profile} tab={activeTab} />
      {/* Профили пӯшида */}
      {!profile.canSeeContent && (
        <section className="flex items-center justify-center gap-3 border-t px-4 py-6">
          <Lock
            className="size-12 shrink-0 rounded-full border border-foreground p-3"
            aria-hidden
          />
          <div>
            <h2 className="font-semibold">
              <T
                text={profile.blocked ? 'Вы заблокировали этот аккаунт' : 'Это закрытый профиль'}
              />
            </h2>
            <p className="text-muted-foreground">
              <T
                text={
                  profile.blocked
                    ? 'Разблокировать его можно в меню профиля.'
                    : 'Подпишитесь на этого пользователя, чтобы видеть его фото и видео.'
                }
              />
            </p>
            {list && (
              <Button asChild variant="outline" className="mt-3 min-h-11">
                <Link
                  href={
                    '/profile/' + profile.username + (activeTab === 'reels' ? '?tab=reels' : '')
                  }
                >
                  <T text="Вернуться к профилю" />
                </Link>
              </Button>
            )}
          </div>
        </section>
      )}
      {profile.canSeeContent && (
        <ProfileHighlights key={profile.id} username={profile.username} isOwner={profile.isOwner} />
      )}
      {/* Вкладка ва рӯйхатҳо */}
      {profile.canSeeContent && (
        <ProfileTabs
          key={activeTab}
          username={profile.username}
          tab={activeTab}
          initialPage={page}
        />
      )}
      {profile.canSeeContent && list && (
        <DialogFollowList
          tab={activeTab}
          key={profile.id + list}
          isOwner={profile.isOwner}
          list={list}
          username={profile.username}
          initialPage={people}
        />
      )}
    </>
  )
}
