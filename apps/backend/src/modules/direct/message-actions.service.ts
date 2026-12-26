import type { ErrorCode } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { visibleAuthor, visibleStory } from '../access/access.service.js'
import { deleteMediaFile } from '../media/media.service.js'
import { canWrite, findChat, myConversations } from './direct.data.js'
import { snapshotMark } from './message.data.js'
import { sendChatEvent } from './messages.events.js'
import { saveMessage } from './messages.service.js'

// Паёми чати ман ва дигарони ҳамон чат. Бегона — null.
async function findMessage(userId: string, messageId: string) {
  const message = await prisma.message.findFirst({
    where: { id: messageId, conversation: myConversations(userId) },
    include: { media: { select: { fileName: true } } },
  })
  if (!message) return null
  const chat = await findChat(userId, message.conversationId)
  return chat && { ...message, chat }
}

// Паёмро аз ҳама нест мекунем. Танҳо паёми худро мумкин.
export async function deleteMessage(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (message?.senderId !== userId) return 'NOT_FOUND'
  const { mediaId, media, chat } = message
  const result = await prisma.$transaction(async (tx) => {
    const { count } = await tx.message.deleteMany({ where: { id: messageId } })
    if (count === 0) return null
    if (!mediaId) return { fileUnused: false }
    // Файли forward шуда дар чати дигар лозим аст.
    const removed = await tx.media.deleteMany({ where: { id: mediaId, messages: { none: {} } } })
    return { fileUnused: removed.count > 0 }
  })
  if (!result) return 'NOT_FOUND'
  if (media && result.fileUnused) await deleteMediaFile(media.fileName)
  sendChatEvent('MESSAGE_DELETED', userId, chat)
}

// Паёмро танҳо аз худам нест мекунам, дигарон мебинанд.
export async function hideMessage(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message) return 'NOT_FOUND'
  await prisma.hiddenMessage.createMany({ data: [{ messageId, userId }], skipDuplicates: true })
}

// Снимки якдафъаина кушода шуд: файл ҳамон замон нест мешавад.
export async function viewSnapshot(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message || message.senderId === userId) return 'NOT_FOUND'
  const { mediaId, media, chat } = message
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
  sendChatEvent('MESSAGE_READ', userId, chat)
}

// Аз як кас як реаксия: нав ба ҷои кӯҳна меистад.
export async function setReaction(
  userId: string,
  messageId: string,
  input: { emoji: string },
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message) return 'NOT_FOUND'
  if (!(await canWrite(userId, message.chat))) return 'CHAT_BLOCKED'
  const { emoji } = input
  await prisma.messageReaction.upsert({
    where: { messageId_userId: { messageId, userId } },
    create: { messageId, userId, emoji },
    update: { emoji },
  })
  sendChatEvent('REACTION', userId, message.chat)
}

export async function removeReaction(
  userId: string,
  messageId: string,
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message) return 'NOT_FOUND'
  const { count } = await prisma.messageReaction.deleteMany({ where: { messageId, userId } })
  if (count > 0) sendChatEvent('REACTION', userId, message.chat)
}

// Пост, Reel ё Story-ро худам ҳоло мебинам? Набинам — ба дигарон ҳам намефиристам.
async function canForward(
  userId: string,
  item: { postId: string | null; reelId: string | null; storyId: string | null },
) {
  const author = visibleAuthor(userId)
  const { postId, reelId, storyId } = item
  if (postId)
    return (await prisma.post.count({ where: { id: postId, author, archivedAt: null } })) > 0
  if (reelId) return (await prisma.reel.count({ where: { id: reelId, author } })) > 0
  if (storyId)
    return (await prisma.story.count({ where: { id: storyId, ...visibleStory(userId) } })) > 0
  return true
}

// Паёмро ба чати дигар мефиристем. Снимки якдафъаина ва капсулаи пӯшида намераванд.
export async function forwardMessage(
  userId: string,
  messageId: string,
  input: { conversationId: string },
): Promise<ErrorCode | undefined> {
  const message = await findMessage(userId, messageId)
  if (!message || message.text === snapshotMark) return 'NOT_FOUND'
  if (message.openAt && message.openAt > new Date()) return 'FORBIDDEN'
  if (!(await canForward(userId, message))) return 'NOT_FOUND'

  const chat = await findChat(userId, input.conversationId)
  if (!chat) return 'NOT_FOUND'
  if (!(await canWrite(userId, chat))) return 'CHAT_BLOCKED'
  await saveMessage({
    conversationId: chat.id,
    senderId: userId,
    text: message.text,
    mediaId: message.mediaId,
    postId: message.postId,
    reelId: message.reelId,
    storyId: message.storyId,
    forwarded: true,
  })
  sendChatEvent('MESSAGE', userId, chat)
}
