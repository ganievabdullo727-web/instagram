import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import ResetScreen from '@/features/account/ResetScreen'

export default async function ResetPasswordPage() {
  if (!(await getCurrentUser())) redirect('/login')
  return (
    <main>
      <ResetScreen />
    </main>
  )
}
