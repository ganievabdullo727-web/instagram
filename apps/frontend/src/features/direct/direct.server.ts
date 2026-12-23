// 011 · Direct · Dev 3 · Daler
// Чтение для страницы на сервере Next.js. null — показать сообщение об ошибке, у одной записи — notFound().
import type { Conversation, ConversationPage, MessagePage } from '@instagram/shared'
import { getErrorCode } from '@/lib/api'
import { getServerApi } from '@/lib/server-api'

export async function getConversations() {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<ConversationPage>('/direct')
    return data
  } catch {
    return null
  }
}

export async function getConversation(conversationId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<Conversation>(`/direct/${conversationId}`)
    return data
  } catch (error) {
    if (getErrorCode(error) === 'NOT_FOUND') return null
    throw error
  }
}

export async function getMessages(conversationId: string) {
  const serverApi = await getServerApi()
  try {
    const { data } = await serverApi.get<MessagePage>(`/direct/${conversationId}/messages`)
    return data
  } catch {
    return null
  }
}
