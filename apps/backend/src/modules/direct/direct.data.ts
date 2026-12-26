import type { Conversation, UserCard } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { canSendMessage } from '../access/access.service.js'
import { isOnline } from '../notifications/notifications.events.js'
import { messageFields, toMessage } from './message.data.js'

export const pageSize = 20
export function conversationFields(userId: string) {
  return {
    id: true,
    title: true,
    updatedAt: true,
    firstUser: { select: userCard },
    secondUser: { select: userCard },
    members: {
      select: { isAdmin: true, readAt: true, user: { select: userCard } },
      orderBy: { createdAt: 'asc' as const },
    },
    cleared: { where: { userId }, select: { clearedAt: true } },
    // Паёмҳое, ки ман аз худам нест кардаам, ба ҳисоб намераванд.
    messages: {
      where: { hidden: { none: { userId } } },
      select: messageFields,
      orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }],
      take: 1,
    },
    _count: {
      select: {
        messages: {
          where: { senderId: { not: userId }, readAt: null, hidden: { none: { userId } } },
        },
      },
    },
  }
}

type ConversationRow = Prisma.ConversationGetPayload<{
  select: ReturnType<typeof conversationFields>
}>

// Чатҳои ман: дукаса ё гурӯҳе, ки дар он ҳастам.
export function myConversations(userId: string): Prisma.ConversationWhereInput {
  return {
    OR: [{ firstUserId: userId }, { secondUserId: userId }, { members: { some: { userId } } }],
  }
}

// Чати ман ва ID-и онҳое, ки паёмро мегиранд. Чати бегона — null.
export async function findChat(userId: string, conversationId: string) {
  const chat = await prisma.conversation.findFirst({
    where: { id: conversationId, ...myConversations(userId) },
    select: {
      id: true,
      title: true,
      firstUserId: true,
      secondUserId: true,
      members: { select: { userId: true } },
    },
  })
  if (!chat) return null
  const everyone = [chat.firstUserId, chat.secondUserId, ...chat.members.map((el) => el.userId)]
  const recipientIds = everyone.filter((el) => el !== null).filter((el) => el !== userId)
  return { id: chat.id, title: chat.title, recipientIds }
}

export type Chat = NonNullable<Awaited<ReturnType<typeof findChat>>>

// Дар гурӯҳ ҳама менависанд. Дар чати дукаса блок ва профили пӯшида месанҷида мешавад.
export async function canWrite(userId: string, chat: Chat) {
  if (chat.title !== null) return true
  return canSendMessage(userId, chat.recipientIds[0])
}

export async function toConversation(userId: string, row: ConversationRow): Promise<Conversation> {
  const clearedAt = row.cleared[0]?.clearedAt
  const last = row.messages.find((el) => !clearedAt || el.createdAt > clearedAt)
  const base = {
    id: row.id,
    title: row.title,
    lastMessage: last ? toMessage(userId, last) : null,
  }

  if (row.title !== null) {
    const me = row.members.find((el) => el.user.id === userId)
    const unreadCount = await prisma.message.count({
      where: {
        conversationId: row.id,
        senderId: { not: userId },
        createdAt: { gt: me?.readAt },
        hidden: { none: { userId } },
      },
    })
    // Гурӯҳ дар рӯйхат мисли як одам намоён мешавад: номаш ба ҷои username меистад.
    const user: UserCard = { id: row.id, username: row.title, fullName: '', avatarId: null }
    const members = row.members.map((el) => el.user)
    const isAdmin = me?.isAdmin ?? false
    return { ...base, user, members, isAdmin, unreadCount, online: false, canSend: true }
  }

  const user = row.firstUser?.id === userId ? row.secondUser : row.firstUser
  if (!user) throw new Error('Дар чати дукаса одам нест: ' + row.id)
  return {
    ...base,
    user,
    members: [],
    isAdmin: false,
    unreadCount: row._count.messages,
    online: await isOnline(user.id),
    canSend: await canSendMessage(userId, user.id),
  }
}
