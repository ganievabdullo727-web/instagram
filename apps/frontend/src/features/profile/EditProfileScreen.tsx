import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import { getProfileSettings } from './profile.server'
import EditProfileForm from './EditProfileForm'

export default async function EditProfileScreen() {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const settings = await getProfileSettings()
  if (!settings) notFound()
  return <EditProfileForm settings={settings} />
}
