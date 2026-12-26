import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import BackHeader from '@/features/interface/BackHeader'
import T from '@/features/preferences/T'
import CloseFriendsList from '@/features/safety/CloseFriendsList'
import { getPeople } from '@/features/safety/safety.server'
import { errorMessages } from '@/lib/error-messages'

export default async function CloseFriendsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const people = await getPeople('close-friends')
  return (
    <main className="mx-auto grid w-full max-w-md gap-4 px-4 py-6">
      <BackHeader title="Близкие друзья" />
      <p className="text-muted-foreground">
        <T text="Только они увидят истории с зелёной звездой. Список никому не показываем." />
      </p>
      {people && <CloseFriendsList username={user.username} initialItems={people} />}
      {!people && (
        <p role="alert" className="text-destructive">
          <T text={errorMessages.SERVER_ERROR} />
        </p>
      )}
    </main>
  )
}
