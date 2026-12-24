import ProfileScreen from '@/features/profile/ProfileScreen'

interface FollowersPageProps {
  searchParams: Promise<{ tab?: string }>
  params: Promise<{ username: string }>
}

export default async function FollowersPage({ params, searchParams }: FollowersPageProps) {
  const { username } = await params
  return (
    <main className="mx-auto w-full max-w-[935px]">
      <ProfileScreen tab={(await searchParams).tab} username={username} list="followers" />
    </main>
  )
}
