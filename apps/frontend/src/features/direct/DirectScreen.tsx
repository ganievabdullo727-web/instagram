import { notFound, redirect } from 'next/navigation'
import { getCurrentUser } from '@/features/account/account.server'
import PreferencesProvider from '@/features/preferences/PreferencesProvider'
import { getLanguage } from '@/features/preferences/preferences.server'
import { getConversation, getConversations, getMessages } from './direct.server'
import DirectView from './DirectView'

interface DirectScreenProps {
  conversationId?: string
}

export default async function DirectScreen({ conversationId }: DirectScreenProps) {
  const user = await getCurrentUser()
  if (!user) redirect('/login')
  const language = await getLanguage()
  const page = await getConversations()
  const showNotes = process.env.TEAM_PREVIEW_DEMO === '1'
  if (!conversationId) {
    return (
      <PreferencesProvider language={language}>
        <DirectView user={user} initialPage={page} showNotes={showNotes} />
      </PreferencesProvider>
    )
  }

  const conversation = await getConversation(conversationId)
  if (!conversation) notFound()
  const messages = await getMessages(conversationId)
  return (
    <PreferencesProvider language={language}>
      <DirectView
        user={user}
        initialPage={page}
        showNotes={showNotes}
        conversation={conversation}
        initialMessages={messages}
      />
    </PreferencesProvider>
  )
}
