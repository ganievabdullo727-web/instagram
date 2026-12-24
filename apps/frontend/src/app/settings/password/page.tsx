import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import PasswordScreen from '@/features/account/PasswordScreen'
export default async function PasswordSettingsPage() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  return (
    <main>
      <PasswordScreen />
    </main>
  )
}
