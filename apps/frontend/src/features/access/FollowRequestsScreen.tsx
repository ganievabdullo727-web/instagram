import Link from 'next/link'
import { redirect } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
import { getCurrentUser } from '@/features/account/account.server'
import { Button } from '@/components/ui/button'
import { getFollowRequests } from './access.server'
import FollowRequestsList from './FollowRequestsList'

export default async function FollowRequestsScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const page = await getFollowRequests()
  return (
    <>
      {/* Заголовок */}
      <header className="relative flex h-12 items-center justify-center">
        <Button variant="ghost" size="icon" className="absolute left-1 size-11" asChild>
          <Link href={'/profile/' + user.username} aria-label="Вернуться в профиль">
            <ChevronLeft className="size-6" />
          </Link>
        </Button>
        <h1 className="font-semibold">Запросы на подписку</h1>
      </header>
      {/* Входящие заявки */}
      <FollowRequestsList initialPage={page} />
    </>
  )
}
