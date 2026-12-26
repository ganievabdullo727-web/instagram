import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import LiveHost from '@/features/live/LiveHost'

export default async function LivePage() {
  if (!(await getCurrentUser())) redirect('/login')
  return (
    <main>
      <LiveHost />
    </main>
  )
}
