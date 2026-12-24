import ProfileScreen from '@/features/profile/ProfileScreen'

interface ProfilePageProps {
  params: Promise<{ username: string }>
  searchParams: Promise<{ tab?: string }>
}

export default async function ProfilePage({ params, searchParams }: ProfilePageProps) {
  const { username } = await params
  return (
    <main className="mx-auto w-full max-w-[935px]">
      <ProfileScreen username={username} tab={(await searchParams).tab} />
    </main>
  )
}
