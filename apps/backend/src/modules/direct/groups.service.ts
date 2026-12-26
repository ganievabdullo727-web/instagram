import type { Conversation, ErrorCode } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { canSendMessage } from '../access/access.service.js'
import { getConversation } from './conversations.service.js'
import { findChat } from './direct.data.js'
import { sendChatEvent } from './messages.events.js'

export const maxMembers = 50

// Онҳое, ки ман ба онҳо навишта метавонам. Дигаронро ба гурӯҳ илова намекунем.
async function allowedPeople(userId: string, userIds: string[]) {
  const allowed: string[] = []
  for (const el of [...new Set(userIds)]) {
    if (await canSendMessage(userId, el)) allowed.push(el)
  }
  return allowed
}

// Гурӯҳи нав. Созанда — админи гурӯҳ.
export async function createGroup(
  userId: string,
  input: { title: string; userIds: string[] },
): Promise<Conversation | ErrorCode> {
  const people = await allowedPeople(userId, input.userIds)
  if (people.length !== new Set(input.userIds).size) return 'CHAT_BLOCKED'
  const members = [{ userId, isAdmin: true }, ...people.map((el) => ({ userId: el }))]
  const group = await prisma.conversation.create({
    data: { title: input.title, members: { create: members } },
    select: { id: true, title: true },
  })
  sendChatEvent('CHAT_CHANGED', userId, { ...group, recipientIds: people })
  return getConversation(userId, group.id)
}

// Гурӯҳе, ки дар он ман админ ҳастам.
async function findMyGroup(userId: string, conversationId: string) {
  const admin = await prisma.groupMember.count({ where: { conversationId, userId, isAdmin: true } })
  if (admin === 0) return null
  return findChat(userId, conversationId)
}

export async function renameGroup(
  userId: string,
  conversationId: string,
  title: string,
): Promise<ErrorCode | undefined> {
  const group = await findMyGroup(userId, conversationId)
  if (!group) return 'NOT_FOUND'
  await prisma.conversation.update({ where: { id: conversationId }, data: { title } })
  sendChatEvent('CHAT_CHANGED', userId, group)
}

export async function addMembers(
  userId: string,
  conversationId: string,
  userIds: string[],
): Promise<ErrorCode | undefined> {
  const group = await findMyGroup(userId, conversationId)
  if (!group) return 'NOT_FOUND'
  const people = await allowedPeople(userId, userIds)
  if (people.length !== new Set(userIds).size) return 'CHAT_BLOCKED'

  const recipientIds = [...new Set([...group.recipientIds, ...people])]
  if (recipientIds.length + 1 > maxMembers) return 'VALIDATION'
  await prisma.groupMember.createMany({
    data: people.map((el) => ({ conversationId, userId: el })),
    skipDuplicates: true,
  })
  sendChatEvent('CHAT_CHANGED', userId, { ...group, recipientIds })
}

// Худам аз гурӯҳ мебароям ё админ касеро мебарорад.
export async function removeMember(
  userId: string,
  conversationId: string,
  memberId: string,
): Promise<ErrorCode | undefined> {
  const group =
    memberId === userId
      ? await findChat(userId, conversationId)
      : await findMyGroup(userId, conversationId)
  if (!group || group.title === null) return 'NOT_FOUND'

  await prisma.$transaction(async (tx) => {
    await tx.groupMember.deleteMany({ where: { conversationId, userId: memberId } })
    const members = await tx.groupMember.findMany({
      where: { conversationId },
      orderBy: { createdAt: 'asc' },
      select: { userId: true, isAdmin: true },
    })
    // Админ рафт — нафари аввал админ мешавад.
    if (members.length > 0 && members.find((el) => el.isAdmin) === undefined) {
      await tx.groupMember.update({
        where: { conversationId_userId: { conversationId, userId: members[0].userId } },
        data: { isAdmin: true },
      })
    }
  })
  sendChatEvent('CHAT_CHANGED', userId, group)
}
