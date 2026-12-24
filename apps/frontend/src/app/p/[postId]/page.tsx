type PostPageProps = { params: Promise<{ postId: string }> }

export default async function PostPage({ params }: PostPageProps) {
  const { postId } = await params

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="text-xl font-semibold break-words">Публикация {postId}</h1>
      <p className="mt-2 text-sm text-muted-foreground">006 · Murod · features/posts</p>
    </main>
  )
}
