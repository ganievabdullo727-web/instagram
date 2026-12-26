import type { Conversation, ConversationPage, ErrorCode } from '@instagram/shared'
import { makeCursor, readCursor } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { canSendMessage, participants } from '../access/access.service.js'
import { deleteMediaFile } from '../media/media.service.js'
import {
  conversationFields,
  findChat,
  myConversations,
  pageSize,
  toConversation,
} from './direct.data.js'
import { sendChatEvent } from './messages.events.js'

// Дар чанд чат паёми нахонда ҳаст.
async function countUnread(userId: string) {
  const hidden = { none: { userId } }
  const pairs = await prisma.conversation.count({
    where: {
      OR: [{ firstUserId: userId }, { secondUserId: userId }],
      messages: { some: { senderId: { not: userId }, readAt: null, hidden } },
    },
  })
  let total = pairs
  const groups = await prisma.groupMember.findMany({
    where: { userId },
    select: { conversationId: true, readAt: true },
  })
  for (const el of groups) {
    const { conversationId, readAt } = el
    const message = await prisma.message.findFirst({
      where: { conversationId, senderId: { not: userId }, createdAt: { gt: readAt }, hidden },
      select: { id: true },
    })
    if (message) total += 1
  }
  return total
}

// Рӯйхати чатҳо: дар боло он чате, ки паёмаш навтар аст.
export async function getConversations(userId: string, cursor?: string): Promise<ConversationPage> {
  const last = cursor ? readCursor(cursor) : null
  const older = last && {
    OR: [{ updatedAt: { lt: last.createdAt } }, { updatedAt: last.createdAt, id: { lt: last.id } }],
  }
  const rows = await prisma.conversation.findMany({
    where: {
      AND: [myConversations(userId), older ?? {}],
      // Чати аз худ несткардаро то паёми нав нишон намедиҳем.
      cleared: { none: { userId, hidden: true } },
    },
    select: conversationFields(userId),
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
  })
  const items: Conversation[] = []
  for (const el of rows.slice(0, pageSize)) items.push(await toConversation(userId, el))
  const end = rows[pageSize - 1]
  return {
    items,
    nextCursor:
      rows.length > pageSize ? makeCursor({ createdAt: end.updatedAt, id: end.id }) : null,
    unreadCount: await countUnread(userId),
  }
}

// Чати дукасаро мекушоем. Набошад — месозем, агар навиштан мумкин бошад.
export async function openConversation(
  userId: string,
  input: { userId: string },
): Promise<Conversation | ErrorCode> {
  const user = await prisma.user.findUnique({ where: { id: input.userId }, select: { id: true } })
  if (!user) return 'NOT_FOUND'
  if (user.id === userId) return 'VALIDATION'

  const pair = participants(userId, user.id)
  const where = { firstUserId_secondUserId: pair }
  const existing = await prisma.conversation.findUnique({ where, select: { id: true } })
  if (!existing) {
    if (!(await canSendMessage(userId, user.id))) return 'CHAT_BLOCKED'
    // Ду дархости якбора ҳам танҳо як чат месозад.
    await prisma.conversation.createMany({ data: [pair], skipDuplicates: true })
  }
  const row = await prisma.conversation.findUniqueOrThrow({
    where,
    select: conversationFields(userId),
  })
  return toConversation(userId, row)
}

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

// Чатро танҳо аз худам нест мекунам. Дар дигарон ҳамааш мемонад.
export async function clearConversation(
  userId: string,
  conversationId: string,
): Promise<ErrorCode | undefined> {
  const chat = await findChat(userId, conversationId)
  if (!chat) return 'NOT_FOUND'
  const now = new Date()
  await prisma.$transaction(async (tx) => {
    await tx.clearedChat.upsert({
      where: { conversationId_userId: { conversationId, userId } },
      create: { conversationId, userId, clearedAt: now },
      update: { clearedAt: now, hidden: true },
    })
    // Нахондаҳо дигар дар ҳисобкунак намонанд.
    await tx.message.updateMany({
      where: { conversationId, senderId: { not: userId }, readAt: null },
      data: { readAt: now },
    })
    await tx.groupMember.updateMany({ where: { conversationId, userId }, data: { readAt: now } })
  })
}

// Чатро аз ҳама нест мекунам, бо файлҳояш. Дар гурӯҳ танҳо админи гурӯҳ метавонад.
export async function deleteConversation(
  userId: string,
  conversationId: string,
): Promise<ErrorCode | undefined> {
  const chat = await findChat(userId, conversationId)
  if (!chat) return 'NOT_FOUND'
  if (chat.title !== null) {
    const admin = await prisma.groupMember.count({
      where: { conversationId, userId, isAdmin: true },
    })
    if (admin === 0) return 'FORBIDDEN'
  }
  const files = await prisma.$transaction(async (tx) => {
    const messages = await tx.message.findMany({
      where: { conversationId, mediaId: { not: null } },
      select: { mediaId: true },
    })
    await tx.conversation.delete({ where: { id: conversationId } })
    const ids = messages.map((el) => el.mediaId).filter((el) => el !== null)
    // Файли forward шуда дар чати дигар лозим аст, ба он даст намерасонем.
    const where = { id: { in: ids }, messages: { none: {} } }
    const unused = await tx.media.findMany({ where, select: { fileName: true } })
    await tx.media.deleteMany({ where })
    return unused
  })
  for (const el of files) await deleteMediaFile(el.fileName)
  sendChatEvent('CHAT_DELETED', userId, chat)
}
