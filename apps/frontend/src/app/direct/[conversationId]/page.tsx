import DirectScreen from '@/features/direct/DirectScreen'

interface ConversationPageProps {
  params: Promise<{ conversationId: string }>
}

export default async function ConversationPage({ params }: ConversationPageProps) {
  const { conversationId } = await params

  return (
    <main>
      <DirectScreen conversationId={conversationId} />
    </main>
  )
}
