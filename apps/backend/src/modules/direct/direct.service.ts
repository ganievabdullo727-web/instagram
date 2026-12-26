import { randomUUID } from 'node:crypto'
import type {
  Conversation,
  ConversationPage,
  ErrorCode,
  Message,
  MessagePage,
  NoteInput,
  NoteTrack,
  SendMessageInput,
} from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { makeCursor, olderThan, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { canSendMessage, visibleAuthor } from '../access/access.service.js'
import { checkMedia, deleteMediaFile } from '../media/media.service.js'
import { isOnline, sendEvent, sendToUser } from '../notifications/notifications.events.js'
import { deleteNote, getNotes, saveNote } from '../preview/preview.service.js'

// 011 · Direct · Dev 3 · Daler
// Имена, аргументы и ответ связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md

const pageSize = 20
// Отдельной колонки для снимка в схеме нет, поэтому его отмечает невидимый знак в тексте.
const snapshotMark = '\u2063snapshot'
const userCard = { id: true, username: true, fullName: true, avatarId: true } as const
const messageFields = {
  id: true,
  conversationId: true,
  senderId: true,
  text: true,
  mediaId: true,
  postId: true,
  createdAt: true,
  readAt: true,
  media: { select: { kind: true } },
  reactions: { select: { userId: true, emoji: true } },
} as const

// Диалог, его участники, последнее сообщение и число непрочитанных от собеседника.
function conversationFields(userId: string) {
  return {
    id: true,
    updatedAt: true,
    firstUser: { select: userCard },
    secondUser: { select: userCard },
    messages: {
      select: messageFields,
      orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
      take: 1,
    },
    _count: { select: { messages: { where: { senderId: { not: userId }, readAt: null } } } },
  }
}

type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageFields }>
type ConversationRow = Prisma.ConversationGetPayload<{
  select: ReturnType<typeof conversationFields>
}>

// Диалог виден только двум его участникам.
export function myConversations(userId: string): Prisma.ConversationWhereInput {
  return { OR: [{ firstUserId: userId }, { secondUserId: userId }] }
}

// О посте отдаётся только ID. Автора, подпись и обложку получатель запрашивает через 006,
// где его доступ проверяется заново, R-052.
function toMessage(row: MessageRow): Message {
  const { media, createdAt, readAt, ...message } = row
  const isSnapshot = message.text === snapshotMark
  const snapshotState = message.mediaId ? 'NEW' : 'VIEWED'
  const fileKind = media?.kind === 'AUDIO' ? 'AUDIO' : 'IMAGE'
  return {
    ...message,
    text: isSnapshot ? '' : message.text,
    snapshot: isSnapshot ? snapshotState : null,
    mediaKind: media ? fileKind : null,
    createdAt: createdAt.toISOString(),
    readAt: readAt?.toISOString() ?? null,
  }
}

async function toConversation(userId: string, row: ConversationRow): Promise<Conversation> {
  const user = row.firstUser.id === userId ? row.secondUser : row.firstUser
  return {
    id: row.id,
    user,
    lastMessage: row.messages.length > 0 ? toMessage(row.messages[0]) : null,
    unreadCount: row._count.messages,
    online: isOnline(user.id),
    canSend: await canSendMessage(userId, user.id),
  }
}

// Сообщение моего диалога и его собеседник. Чужое — null.
async function findMessage(userId: string, messageId: string) {
  const row = await prisma.message.findFirst({
    where: { id: messageId, conversation: myConversations(userId) },
    select: {
      senderId: true,
      conversationId: true,
      mediaId: true,
      media: { select: { fileName: true } },
      conversation: { select: { firstUserId: true, secondUserId: true } },
    },
  })
  if (!row) return null
  const { conversation, ...message } = row
  const { firstUserId, secondUserId } = conversation
  return { ...message, partnerId: firstUserId === userId ? secondUserId : firstUserId }
}

// Сигнал собеседнику: перечитать диалог targetId через API.
function sendMessageEvent(
  kind: 'MESSAGE' | 'MESSAGE_DELETED' | 'MESSAGE_READ' | 'REACTION',
  actorId: string,
  recipientId: string,
  targetId: string,
) {
  sendEvent({ id: randomUUID(), kind, actorId, recipientId, targetId })
}

// GET /api/direct · 011-AC1, 011-AC3, 011-AC12, 011-AC17
// Мои диалоги, сверху с последним сообщением: порядок и курсор по updatedAt. unreadCount — непрочитанные от собеседника.
export async function getConversations(userId: string, cursor?: string): Promise<ConversationPage> {
  const last = cursor ? readCursor(cursor) : null
  const older = last && {
    OR: [{ updatedAt: { lt: last.createdAt } }, { updatedAt: last.createdAt, id: { lt: last.id } }],
  }
  const rows = await prisma.conversation.findMany({
    where: { AND: [myConversations(userId), older ?? {}] },
    select: conversationFields(userId),
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
  })
  const items: Conversation[] = []
  for (const el of rows.slice(0, pageSize)) items.push(await toConversation(userId, el))
  const unreadCount = await prisma.conversation.count({
    where: {
      ...myConversations(userId),
      messages: { some: { senderId: { not: userId }, readAt: null } },
    },
  })
  const end = rows[pageSize - 1]
  return {
    items,
    nextCursor:
      rows.length > pageSize ? makeCursor({ createdAt: end.updatedAt, id: end.id }) : null,
    unreadCount,
  }
}

// POST /api/direct · 011-AC2, 011-AC4, 011-AC5, 011-AC6
// Найти или создать диалог. С собой нельзя. Меньший ID пишется первым. Новый диалог требует права
// canSendMessage, готовый открывается и после отписки, чтобы была видна история.
export async function openConversation(
  userId: string,
  input: { userId: string },
): Promise<Conversation | ErrorCode> {
  const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { id: true } })
  if (!user) return 'NOT_FOUND'
  if (user.id === userId) return 'VALIDATION'

  const [firstUserId, secondUserId] = [userId, user.id].sort()
  const pair = { firstUserId, secondUserId }
  const where = { firstUserId_secondUserId: pair }
  const existing = await prisma.conversation.findUnique({ where, select: { id: true } })
  if (!existing) {
    if (!(await canSendMessage(userId, user.id))) return 'CHAT_BLOCKED'
    // Два одновременных запроса оставят один диалог.
    await prisma.conversation.createMany({ data: [pair], skipDuplicates: true })
  }
  const row = await prisma.conversation.findUniqueOrThrow({
    where,
    select: conversationFields(userId),
  })
  return toConversation(userId, row)
}

// GET /api/direct/:conversationId · 011-AC1, 011-AC3, 011-AC7
// Один диалог. Не участник — NOT_FOUND.
export async function getConversation(
  userId: string,
  conversationId: string,
): Promise<Conversation | ErrorCode> {
  const row = await prisma.conversation.findFirst({
    where: { id: conversationId, ...myConversations(userId) },
    select: conversationFields(userId),
  })
  if (!row) return 'NOT_FOUND'
  return toConversation(userId, row)
}

// GET /api/direct/:conversationId/messages · 011-AC1, 011-AC3
// Сообщения, новые сверху. Старые остаются доступны и после отписки. Не участник — NOT_FOUND.
export async function getMessages(
  userId: string,
  conversationId: string,
  cursor?: string,
): Promise<MessagePage | ErrorCode> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, ...myConversations(userId) },
    select: { id: true },
  })
  if (!conversation) return 'NOT_FOUND'

  const rows = await prisma.message.findMany({
    where: { conversationId, ...olderThan(cursor) },
    select: messageFields,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
  })
  return {
    items: rows.slice(0, pageSize).map((el) => toMessage(el)),
    nextCursor: rows.length > pageSize ? makeCursor(rows[pageSize - 1]) : null,
  }
}

// POST /api/direct/:conversationId/messages · 011-AC7, 011-AC8, 011-AC9, 011-AC10
// Проверить canSendMessage при каждой отправке, запрет — CHAT_BLOCKED. Файл проверить через
// checkMedia. Пост должен быть доступен отправителю. После транзакции sendEvent с видом MESSAGE.
export async function sendMessage(
  userId: string,
  conversationId: string,
  input: SendMessageInput,
): Promise<Message | ErrorCode> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, ...myConversations(userId) },
    select: { firstUserId: true, secondUserId: true },
  })
  if (!conversation) return 'NOT_FOUND'
  const { firstUserId, secondUserId } = conversation
  const recipientId = firstUserId === userId ? secondUserId : firstUserId
  if (!(await canSendMessage(userId, recipientId))) return 'CHAT_BLOCKED'

  const { mediaId, postId, snapshot } = input
  const text = snapshot ? snapshotMark : input.text
  if (!snapshot && text === snapshotMark) return 'VALIDATION'
  if (mediaId) {
    const code = await checkMedia(userId, [mediaId], 'MESSAGE')
    if (code) return code
  }
  if (snapshot) {
    const photo = await prisma.media.count({ where: { id: mediaId, kind: 'IMAGE' } })
    if (photo === 0) return 'VALIDATION'
  }
  if (postId) {
    const post = await prisma.post.findFirst({
      where: { id: postId, archivedAt: null, author: visibleAuthor(userId) },
      select: { id: true },
    })
    if (!post) return 'NOT_FOUND'
  }

  const row = await prisma.$transaction(async (tx) => {
    const message = await tx.message.create({
      data: { conversationId, senderId: userId, text, mediaId, postId },
      select: messageFields,
    })
    await tx.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: message.createdAt },
    })
    return message
  })
  sendMessageEvent('MESSAGE', userId, recipientId, conversationId)
  return toMessage(row)
}

// PUT /api/direct/:conversationId/read · 011-AC13, 011-AC14, 011-AC17
// Поставить readAt сообщениям собеседника. Потом sendEvent MESSAGE_READ.
export async function readMessages(
  userId: string,
  conversationId: string,
): Promise<ErrorCode | undefined> {
  const conversation = await prisma.conversation.findFirst({
    where: { id: conversationId, ...myConversations(userId) },
    select: { firstUserId: true, secondUserId: true },
  })
  if (!conversation) return 'NOT_FOUND'
  const { firstUserId, secondUserId } = conversation
  const senderId = firstUserId === userId ? secondUserId : firstUserId
  const { count } = await prisma.message.updateMany({
    where: { conversationId, senderId, readAt: null },
    data: { readAt: new Date() },
  })
  if (count > 0) sendMessageEvent('MESSAGE_READ', userId, senderId, conversationId)
}

// DELETE /api/messages/:messageId · 011-AC15
// Отменить своё сообщение у обоих вместе с файлом. Потом sendEvent MESSAGE_DELETED.
export async function deleteMessage(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (message?.senderId !== userId) return 'NOT_FOUND'
  const deleted = await prisma.$transaction(async (tx) => {
    const { count } = await tx.message.deleteMany({ where: { id: messageId } })
    if (count > 0 && message.mediaId) await tx.media.delete({ where: { id: message.mediaId } })
    return count > 0
  })
  if (!deleted) return 'NOT_FOUND'
  if (message.media) await deleteMediaFile(message.media.fileName)
  sendMessageEvent('MESSAGE_DELETED', userId, message.partnerId, message.conversationId)
}

// PUT /api/messages/:messageId/view
// Собеседник открыл снимок: файл сразу удаляется, второй раз его не получить. Отправитель свой
// снимок так не открывает.
export async function viewSnapshot(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message || message.senderId === userId) return 'NOT_FOUND'
  const { mediaId, media, partnerId, conversationId } = message
  if (!mediaId || !media) return 'NOT_FOUND'
  const viewed = await prisma.$transaction(async (tx) => {
    const { count } = await tx.message.updateMany({
      where: { id: messageId, text: snapshotMark, mediaId },
      data: { mediaId: null, readAt: new Date() },
    })
    if (count > 0) await tx.media.delete({ where: { id: mediaId } })
    return count > 0
  })
  if (!viewed) return 'NOT_FOUND'
  await deleteMediaFile(media.fileName)
  sendMessageEvent('MESSAGE_READ', userId, partnerId, conversationId)
}

// PUT /api/messages/:messageId/reaction · 011-AC11
// Одна реакция от человека, новая заменяет старую. Потом sendEvent REACTION. Когда писать нельзя,
// реакция тоже запрещена, иначе она обходила бы запрет 011-AC7.
export async function setReaction(
  userId: string,
  messageId: string,
  input: { emoji: string },
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message) return 'NOT_FOUND'
  if (!(await canSendMessage(userId, message.partnerId))) return 'CHAT_BLOCKED'
  const { emoji } = input
  await prisma.messageReaction.upsert({
    where: { messageId_userId: { messageId, userId } },
    create: { messageId, userId, emoji },
    update: { emoji },
  })
  sendMessageEvent('REACTION', userId, message.partnerId, message.conversationId)
}

// DELETE /api/messages/:messageId/reaction · 011-AC11
// Убрать свою реакцию.
export async function removeReaction(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message) return 'NOT_FOUND'
  const { count } = await prisma.messageReaction.deleteMany({ where: { messageId, userId } })
  if (count > 0) sendMessageEvent('REACTION', userId, message.partnerId, message.conversationId)
}

// Заметки хранит модуль preview · Dev 1. Direct добавляет к ним музыку, упоминания и сигналы.
export const noteTracks = ['morning', 'neon', 'rain', 'drive', 'dream', 'party'] as const

type NoteRow = Awaited<ReturnType<typeof saveNote>>

// Музыка записана в конце текста знаком ♫ и номером: отдельной колонки в схеме нет.
function toNote({ text, ...note }: NoteRow) {
  const found = text.match(/^(.*?) ?♫(\d)$/s)
  const track: NoteTrack | null = found ? (noteTracks[Number(found[2])] ?? null) : null
  return { ...note, text: track && found ? found[1] : text, track }
}

// GET /api/direct/notes
export async function getMyNotes(userId: string) {
  const { own, items } = await getNotes(userId)
  return { own: own && toNote(own), items: items.map((el) => toNote(el)) }
}

// Круг тех, кто видит заметку: подписка одобрена в обе стороны, как в getNotes.
async function sendNoteEvent(userId: string) {
  const friends = await prisma.user.findMany({
    where: {
      followers: { some: { status: 'ACCEPTED', followerId: userId } },
      following: { some: { status: 'ACCEPTED', ownerId: userId } },
    },
    select: { id: true, username: true },
  })
  for (const el of friends) sendToUser(el.id, 'note', { userId })
  return friends
}

// PUT /api/direct/notes
// Новая заметка заменяет прежнюю и живёт 24 часа. Упомянутый через @ друг получает сигнал.
export async function saveMyNote(userId: string, { text, track }: NoteInput) {
  const mark = track ? '♫' + noteTracks.indexOf(track) : ''
  const note = await saveNote(userId, (text + ' ' + mark).trim())
  const friends = await sendNoteEvent(userId)
  // Точка в конце предложения не входит в имя.
  const names = [...text.toLowerCase().matchAll(/@([a-z0-9._]*[a-z0-9_])/g)].map((el) => el[1])
  for (const el of friends) {
    if (names.includes(el.username)) {
      sendToUser(el.id, 'mention', { username: note.user.username })
    }
  }
  return toNote(note)
}

// DELETE /api/direct/notes
export async function deleteMyNote(userId: string) {
  await deleteNote(userId)
  await sendNoteEvent(userId)
}
