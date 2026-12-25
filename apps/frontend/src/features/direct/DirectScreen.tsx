import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import { getConversation, getConversations, getMessages } from './direct.server'
import DirectView from './DirectView'

interface DirectScreenProps {
  conversationId?: string
}

export default async function DirectScreen({ conversationId }: DirectScreenProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const page = await getConversations()
  if (!conversationId) return <DirectView user={user} initialPage={page} />

  const conversation = await getConversation(conversationId)
  if (!conversation) notFound()
  const messages = await getMessages(conversationId)
  return (
    <DirectView
      user={user}
      initialPage={page}
      conversation={conversation}
      initialMessages={messages}
    />
  )
}
