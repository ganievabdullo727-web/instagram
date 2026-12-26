import Link from 'next/link'
import { redirect } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { getCurrentUser } from '@/features/account/account.server'
import { getLive } from '@/features/live/live.server'
import LiveViewer from '@/features/live/LiveViewer'
import T from '@/features/preferences/T'

interface LiveUserPageProps {
  params: Promise<{ username: string }>
}

export default async function LiveUserPage({ params }: LiveUserPageProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const { username } = await params
  if (username === user.username) redirect('/live')
  const live = await getLive(username)
  if (live)
    return (
      <main>
        <LiveViewer key={live.id} live={live} />
      </main>
    )
  return (
    <main className="grid justify-items-center gap-4 px-4 py-20 text-center">
      <h1 className="text-xl font-semibold">
        <T text="Эфир завершён." />
      </h1>
      <Button asChild variant="secondary" className="h-11">
        <Link href={'/profile/' + username}>
          <T text="Открыть профиль" />
        </Link>
      </Button>
    </main>
  )
}
