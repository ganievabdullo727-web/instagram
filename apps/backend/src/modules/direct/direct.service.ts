import type {
  Conversation,
  ConversationPage,
  ErrorCode,
  Message,
  MessagePage,
  SendMessageInput,
} from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 011 · Direct · Dev 3 · Daler
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

// GET /api/direct · 011-AC1, 011-AC3, 011-AC12, 011-AC17
// Мои диалоги, сверху с последним сообщением: порядок и курсор по updatedAt. unreadCount — непрочитанные от собеседника.
export async function getConversations(userId: string, cursor?: string): Promise<ConversationPage> {
  return notReady('011 getConversations', { userId, cursor })
}

// POST /api/direct · 011-AC2, 011-AC4, 011-AC5, 011-AC6
// Найти или создать диалог. С собой нельзя. Меньший ID пишется первым. Право писать даёт
// canSendMessage.
export async function openConversation(
  userId: string,
  input: { userId: string },
): Promise<Conversation | ErrorCode> {
  return notReady('011 openConversation', { userId, input })
}

// GET /api/direct/:conversationId · 011-AC1, 011-AC3, 011-AC7
// Один диалог. Не участник — NOT_FOUND.
export async function getConversation(
  userId: string,
  conversationId: string,
): Promise<Conversation | ErrorCode> {
  return notReady('011 getConversation', { userId, conversationId })
}

// GET /api/direct/:conversationId/messages · 011-AC1, 011-AC3
// Сообщения, новые сверху. Старые остаются доступны и после отписки. Не участник — NOT_FOUND.
export async function getMessages(
  userId: string,
  conversationId: string,
  cursor?: string,
): Promise<MessagePage | ErrorCode> {
  return notReady('011 getMessages', { userId, conversationId, cursor })
}

// POST /api/direct/:conversationId/messages · 011-AC7, 011-AC8, 011-AC9, 011-AC10
// Проверить canSendMessage при каждой отправке, запрет — CHAT_BLOCKED. Файл проверить через
// checkMedia. После транзакции sendEvent с видом MESSAGE.
export async function sendMessage(
  userId: string,
  conversationId: string,
  input: SendMessageInput,
): Promise<Message | ErrorCode> {
  return notReady('011 sendMessage', { userId, conversationId, input })
}

// PUT /api/direct/:conversationId/read · 011-AC13, 011-AC14, 011-AC17
// Поставить readAt сообщениям собеседника. Потом sendEvent MESSAGE_READ.
export async function readMessages(
  userId: string,
  conversationId: string,
): Promise<ErrorCode | undefined> {
  return notReady('011 readMessages', { userId, conversationId })
}

// DELETE /api/messages/:messageId · 011-AC15
// Отменить своё сообщение у обоих вместе с файлом. Потом sendEvent MESSAGE_DELETED.
export async function deleteMessage(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  return notReady('011 deleteMessage', { userId, messageId })
}

// PUT /api/messages/:messageId/reaction · 011-AC11
// Одна реакция от человека, новая заменяет старую. Потом sendEvent REACTION.
export async function setReaction(
  userId: string,
  messageId: string,
  input: { emoji: string },
): Promise<ErrorCode | undefined> {
  return notReady('011 setReaction', { userId, messageId, input })
}

// DELETE /api/messages/:messageId/reaction · 011-AC11
// Убрать свою реакцию.
export async function removeReaction(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  return notReady('011 removeReaction', { userId, messageId })
}
