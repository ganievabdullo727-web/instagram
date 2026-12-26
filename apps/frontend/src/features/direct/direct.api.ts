// 011 · Direct · Dev 3 · Daler
// Запросы из браузера: кнопки, формы и догрузка списков.
import type {
  Conversation,
  ConversationPage,
  ErrorCode,
  Message,
  MessagePage,
  Note,
  NoteInput,
  NoteList,
  Post,
  SendMessageInput,
  UserCard,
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

// Поиск собеседника во время набора. preview=1 не записывает каждую букву в историю 004.
export async function searchPartners(q: string) {
  try {
    const { data } = await api.get<UserCard[]>('/search/users', { params: { q, preview: '1' } })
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

// Пересланный пост. Доступ получателя заново проверяет 006, без права — NOT_FOUND, R-052.
export async function getSharedPost(postId: string): Promise<Post | ErrorCode> {
  try {
    const { data } = await api.get<Post>(`/posts/${postId}`)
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

// Снимок сначала загружается в память, затем сервер удаляет файл. Второй раз его не открыть.
export async function openSnapshot(messageId: string, mediaId: string): Promise<Blob | ErrorCode> {
  try {
    const { data } = await api.get<Blob>(`/media/${mediaId}`, { responseType: 'blob' })
    await api.put(`/messages/${messageId}/view`)
    return data
  } catch (error) {
    const code = getErrorCode(error)
    // Ответ с ошибкой для файла тоже приходит как Blob, поэтому кода в нём не видно.
    return code === 'SERVER_ERROR' ? 'NOT_FOUND' : code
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

export async function getNotes() {
  try {
    const { data } = await api.get<NoteList>('/direct/notes')
    return data
  } catch {
    return null
  }
}

// Строка — код ошибки, объект — готовая запись.
export async function saveNote(input: NoteInput): Promise<Note | ErrorCode> {
  try {
    const { data } = await api.put<Note>('/direct/notes', input)
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function deleteNote(): Promise<ErrorCode | undefined> {
  try {
    await api.delete('/direct/notes')
  } catch (error) {
    return getErrorCode(error)
  }
}
