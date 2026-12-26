import type { Prisma } from '../../generated/prisma/client.js'
import { getNames } from '../../lib/text.js'
import { notBlocked } from '../access/access.service.js'
import { createNotification } from './notifications.events.js'

type MentionInput = {
  actorId: string
  // Соҳиби пост ё Reel. Профилаш пӯшида бошад, ба бегона хабар намеравад.
  ownerId: string
  text: string
  // Ин одам аллакай хабари дигар гирифт.
  skipId?: string
  target: { postId?: string; reelId?: string; commentId?: string }
}

// Барои ҳар @ном хабар месозем. sendEvent-ро баъди транзаксия даъват кунед.
export async function notifyMentions(tx: Prisma.TransactionClient, input: MentionInput) {
  const { actorId, ownerId, text, skipId, target } = input
  const names = getNames(text)
  if (names.length === 0) return []

  const users = await tx.user.findMany({
    where: {
      username: { in: names },
      id: { notIn: skipId ? [actorId, skipId] : [actorId] },
      ...notBlocked(actorId),
    },
    select: {
      id: true,
      following: { where: { ownerId, status: 'ACCEPTED' }, select: { id: true } },
    },
  })
  const owner = await tx.user.findUniqueOrThrow({
    where: { id: ownerId },
    select: { isPrivate: true },
  })
  const allowed = users.filter(
    (el) => !owner.isPrivate || el.id === ownerId || el.following.length > 0,
  )
  const notices = allowed.map((el) => ({
    kind: 'MENTION' as const,
    actorId,
    recipientId: el.id,
    ...target,
  }))
  for (const el of notices) await createNotification(tx, el)
  return notices
}
