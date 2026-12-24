type ReelPageProps = { params: Promise<{ reelId: string }> }

export default async function ReelPage({ params }: ReelPageProps) {
  const { reelId } = await params

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="text-xl font-semibold break-words">Reel {reelId}</h1>
      <p className="mt-2 text-sm text-muted-foreground">009 · Murod · features/stories-reels</p>
    </main>
  )
}
