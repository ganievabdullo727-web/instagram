type ConversationPageProps = { params: Promise<{ conversationId: string }> }

export default async function ConversationPage({ params }: ConversationPageProps) {
  const { conversationId } = await params

  return (
    <main className="mx-auto w-full max-w-4xl p-6">
      <h1 className="text-xl font-semibold break-words">Чат {conversationId}</h1>
      <p className="mt-2 text-sm text-muted-foreground">011 · Daler · features/direct</p>
    </main>
  )
}
