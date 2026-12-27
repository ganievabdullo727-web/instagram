import type { Prisma } from '../../generated/prisma/client.js'
import { prisma } from '../../lib/prisma.js'

// Як қоида барои ҳама: кӣ чиро мебинад ва кӣ ба кӣ навишта метавонад. Нусха накунед, аз ин ҷо гиред.

// ID-и хурд аввал: барои ду кас ҳамеша як чат мебарояд.
export function participants(a: string, b: string) {
  return a < b ? { firstUserId: a, secondUserId: b } : { firstUserId: b, secondUserId: a }
}

// Аккаунти хизматии админ дар байни одамон намебарояд. Худаш худро мебинад.
export function notHidden(userId: string) {
  return { OR: [{ isHidden: false }, { id: userId }] } satisfies Prisma.UserWhereInput
}

// Мо якдигарро блок накардаем, админ ин одамро набастааст ва аккаунт хизматӣ нест.
export function notBlocked(userId: string) {
  return {
    bannedAt: null,
    AND: [notHidden(userId)],
    blocks: { none: { blockedId: userId } },
    blockedBy: { none: { blockerId: userId } },
  } satisfies Prisma.UserWhereInput
}

// Муаллифро мебинам: худам, профили кушода ё обунаи ман қабул шудааст.
// Мисол: prisma.post.findMany({ where: { archivedAt: null, author: visibleAuthor(userId) } })
export function visibleAuthor(userId: string): Prisma.UserWhereInput {
  return {
    ...notBlocked(userId),
    OR: [
      { id: userId },
      { isPrivate: false },
      { followers: { some: { followerId: userId, status: 'ACCEPTED' } } },
    ],
  }
}

// Story-и «барои дӯстони наздик»-ро танҳо муаллиф ва дӯстонаш мебинанд.
export function visibleStory(userId: string): Prisma.StoryWhereInput {
  return {
    author: visibleAuthor(userId),
    OR: [
      { closeOnly: false },
      { authorId: userId },
      { author: { closeFriends: { some: { friendId: userId } } } },
    ],
  }
}

// Ҳамон қоида барои як соҳиб.
export async function canSeeContent(viewerId: string, ownerId: string): Promise<boolean> {
  const owner = await prisma.user.findFirst({
    where: { id: ownerId, ...visibleAuthor(viewerId) },
    select: { id: true },
  })
  return !!owner
}

// Ба ин одам навиштан мумкин? Блок ё ChatRestriction бошад — не.
// Ба профили пӯшида паёми якум танҳо баъди қабули обуна меравад.
export async function canSendMessage(senderId: string, recipientId: string): Promise<boolean> {
  if (senderId === recipientId) return false
  const open = await prisma.user.count({ where: { id: recipientId, ...notBlocked(senderId) } })
  if (open === 0) return false

  const chat = await prisma.conversation.findUnique({
    where: { firstUserId_secondUserId: participants(senderId, recipientId) },
    select: { _count: { select: { restrictions: true } } },
  })
  if (chat) return chat._count.restrictions === 0
  return canSeeContent(senderId, recipientId)
}

// Профилро пӯшид — обуначиён мемонанд. Кушод — заявкаҳо ва манъи чат нест мешаванд.
export async function changePrivacy(
  tx: Prisma.TransactionClient,
  ownerId: string,
  isPrivate: boolean,
): Promise<void> {
  await tx.user.update({ where: { id: ownerId }, data: { isPrivate } })
  if (isPrivate) return
  await tx.follow.deleteMany({ where: { ownerId, status: 'PENDING' } })
  await tx.chatRestriction.deleteMany({ where: { ownerId } })
}
