type FollowersPageProps = { params: Promise<{ username: string }> }

export default async function FollowersPage({ params }: FollowersPageProps) {
  const { username } = await params

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="text-xl font-semibold break-words">Подписчики {username}</h1>
      <p className="mt-2 text-sm text-muted-foreground">002 · Abdullo · features/profile</p>
    </main>
  )
}
