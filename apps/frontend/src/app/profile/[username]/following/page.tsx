import ProfileScreen from '@/features/profile/ProfileScreen'

interface FollowingPageProps {
  searchParams: Promise<{ tab?: string }>
  params: Promise<{ username: string }>
}

export default async function FollowingPage({ params, searchParams }: FollowingPageProps) {
  const { username } = await params
  return (
    <main className="mx-auto w-full max-w-[935px]">
      <ProfileScreen tab={(await searchParams).tab} username={username} list="following" />
    </main>
  )
}
