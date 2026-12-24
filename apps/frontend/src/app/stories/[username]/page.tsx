type StoryViewerPageProps = { params: Promise<{ username: string }> }

export default async function StoryViewerPage({ params }: StoryViewerPageProps) {
  const { username } = await params

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="text-xl font-semibold break-words">Истории {username}</h1>
      <p className="mt-2 text-sm text-muted-foreground">009 · Murod · features/stories-reels</p>
    </main>
  )
}
