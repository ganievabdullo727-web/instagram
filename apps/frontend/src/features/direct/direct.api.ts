// 011 · Direct · Dev 3 · Daler
// Запросы из браузера: кнопки, формы и догрузка списков.
import type {
  Conversation,
  ConversationPage,
  ErrorCode,
  Message,
  MessagePage,
  SendMessageInput,
} from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function getConversationsPage(cursor?: string) {
  try {
    const { data } = await api.get<ConversationPage>('/direct', { params: { cursor } })
    return data
  } catch {
    return null
  }
}

// Строка — код ошибки, объект — готовая запись.
export async function openConversation(input: {
  userId: string
}): Promise<Conversation | ErrorCode> {
  try {
    const { data } = await api.post<Conversation>('/direct', input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

// Свежее присутствие и право писать для открытого чата.
export async function getConversationById(conversationId: string) {
  try {
    const { data } = await api.get<Conversation>(`/direct/${conversationId}`)
    return data
  } catch {
    return null
  }
}

export async function getMessagesPage(conversationId: string, cursor?: string) {
  try {
    const { data } = await api.get<MessagePage>(`/direct/${conversationId}/messages`, {
      params: { cursor },
    })
    return data
  } catch {
    return null
  }
}

// Строка — код ошибки, объект — готовая запись.
export async function sendMessage(
  conversationId: string,
  input: SendMessageInput,
): Promise<Message | ErrorCode> {
  try {
    const { data } = await api.post<Message>(`/direct/${conversationId}/messages`, input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function readMessages(conversationId: string): Promise<ErrorCode | undefined> {
  try {
    await api.put(`/direct/${conversationId}/read`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteMessage(messageId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/messages/${messageId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function setReaction(
  messageId: string,
  input: { emoji: string },
): Promise<ErrorCode | undefined> {
  try {
    await api.put(`/messages/${messageId}/reaction`, input)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function removeReaction(messageId: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/messages/${messageId}/reaction`)
  } catch (error) {
    return getErrorCode(error)
  }
}
