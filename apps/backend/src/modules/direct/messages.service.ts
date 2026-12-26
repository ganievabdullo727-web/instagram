import type { ErrorCode, Message, MessagePage, SendMessageInput } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor, visibleStory } from '../access/access.service.js'
import { checkMedia } from '../media/media.service.js'
import { canWrite, findChat, pageSize } from './direct.data.js'
import { messageFields, snapshotMark, toMessage } from './message.data.js'
import { sendChatEvent } from './messages.events.js'

const day = 24 * 60 * 60 * 1000

// Паёмҳои чат, навҳо дар боло. Несткардаҳои худам намебароянд.
export async function getMessages(
  userId: string,
  conversationId: string,
  cursor?: string,
): Promise<MessagePage | ErrorCode> {
  if (!(await findChat(userId, conversationId))) return 'NOT_FOUND'
  const cleared = await prisma.clearedChat.findUnique({
    where: { conversationId_userId: { conversationId, userId } },
    select: { clearedAt: true },
  })
  const rows = await prisma.message.findMany({
    where: {
      conversationId,
      hidden: { none: { userId } },
      AND: [olderThan(cursor), cleared ? { createdAt: { gt: cleared.clearedAt } } : {}],
    },
    select: messageFields,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
  })
  return {
    items: rows.slice(0, pageSize).map((el) => toMessage(userId, el)),
    nextCursor: rows.length > pageSize ? makeCursor(rows[pageSize - 1]) : null,
  }
}

// Файл, пост, Reel ва Story: фиристанда бояд худаш онҳоро бинад.
async function checkContent(
  userId: string,
  conversationId: string,
  input: SendMessageInput,
): Promise<ErrorCode | undefined> {
  const { mediaId, postId, reelId, storyId, replyToId, snapshot } = input
  if (mediaId) {
    const code = await checkMedia(userId, [mediaId], 'MESSAGE')
    if (code) return code
  }
  if (snapshot) {
    const photo = await prisma.media.count({ where: { id: mediaId, kind: 'IMAGE' } })
    if (photo === 0) return 'VALIDATION'
  }
  const author = visibleAuthor(userId)
  if (postId) {
    const post = await prisma.post.count({ where: { id: postId, archivedAt: null, author } })
    if (post === 0) return 'NOT_FOUND'
  }
  if (reelId) {
    const reel = await prisma.reel.count({ where: { id: reelId, author } })
    if (reel === 0) return 'NOT_FOUND'
  }
  if (storyId) {
    const createdAt = { gt: new Date(Date.now() - day) }
    const story = await prisma.story.count({
      where: { id: storyId, createdAt, ...visibleStory(userId) },
    })
    if (story === 0) return 'NOT_FOUND'
  }
  if (replyToId) {
    const reply = await prisma.message.count({ where: { id: replyToId, conversationId } })
    if (reply === 0) return 'NOT_FOUND'
  }
}

// Паём менависем ва чатро ба болои рӯйхат мебарорем. Forward ҳам аз ҳамин ҷо мегузарад.
export async function saveMessage(data: Prisma.MessageUncheckedCreateInput) {
  return prisma.$transaction(async (tx) => {
    const message = await tx.message.create({ data, select: messageFields })
    const { conversationId, createdAt } = message
    await tx.conversation.update({
      where: { id: conversationId },
      data: { updatedAt: createdAt },
    })
    // Паёми нав омад: чати несткарда боз дар рӯйхат пайдо мешавад.
    await tx.clearedChat.updateMany({ where: { conversationId }, data: { hidden: false } })
    return message
  })
}

export async function sendMessage(
  userId: string,
  conversationId: string,
  input: SendMessageInput,
): Promise<Message | ErrorCode> {
  const chat = await findChat(userId, conversationId)
  if (!chat) return 'NOT_FOUND'
  if (!(await canWrite(userId, chat))) return 'CHAT_BLOCKED'

  const { snapshot, openAt, ...fields } = input
  if (!snapshot && input.text === snapshotMark) return 'VALIDATION'
  const code = await checkContent(userId, conversationId, input)
  if (code) return code

  const row = await saveMessage({
    ...fields,
    text: snapshot ? snapshotMark : input.text,
    openAt: openAt ? new Date(openAt) : undefined,
    conversationId,
    senderId: userId,
  })
  sendChatEvent('MESSAGE', userId, chat)
  return toMessage(userId, row)
}

// Ҳамаи паёмҳои дигарон хонда шуд.
export async function readMessages(
  userId: string,
  conversationId: string,
): Promise<ErrorCode | undefined> {
  const chat = await findChat(userId, conversationId)
  if (!chat) return 'NOT_FOUND'
  const readAt = new Date()
  const { count } = await prisma.message.updateMany({
    where: { conversationId, senderId: { not: userId }, readAt: null },
    data: { readAt },
  })
  await prisma.groupMember.updateMany({ where: { conversationId, userId }, data: { readAt } })
  if (count > 0) sendChatEvent('MESSAGE_READ', userId, chat)
}
