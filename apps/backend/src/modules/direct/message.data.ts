import type { Message } from '@instagram/shared'
import type { Prisma } from '../../generated/prisma/client.js'

// Снимки якдафъаина дар база сутун надорад: онро ин аломати ноаён нишон медиҳад.
export const snapshotMark = '\u2063snapshot'

export const messageFields = {
  id: true,
  conversationId: true,
  senderId: true,
  text: true,
  mediaId: true,
  postId: true,
  reelId: true,
  storyId: true,
  forwarded: true,
  openAt: true,
  createdAt: true,
  readAt: true,
  media: { select: { kind: true } },
  replyTo: {
    select: {
      id: true,
      senderId: true,
      text: true,
      openAt: true,
      media: { select: { kind: true } },
    },
  },
  reactions: { select: { userId: true, emoji: true } },
} as const

export type MessageRow = Prisma.MessageGetPayload<{ select: typeof messageFields }>

// Капсулаи вақт: то рӯзи кушодан матн ва файл аз сервер намебарояд.
function isLocked(userId: string, row: { senderId: string; openAt: Date | null }) {
  return row.senderId !== userId && row.openAt !== null && row.openAt > new Date()
}

export function toMessage(userId: string, row: MessageRow): Message {
  const isSnapshot = row.text === snapshotMark
  const locked = isLocked(userId, row)
  const { replyTo } = row
  const quoteHidden = replyTo && (replyTo.text === snapshotMark || isLocked(userId, replyTo))
  return {
    id: row.id,
    conversationId: row.conversationId,
    senderId: row.senderId,
    text: isSnapshot || locked ? '' : row.text,
    mediaId: locked ? null : row.mediaId,
    mediaKind: !locked && row.media ? toKind(row.media.kind) : null,
    postId: locked ? null : row.postId,
    reelId: locked ? null : row.reelId,
    storyId: locked ? null : row.storyId,
    snapshot: isSnapshot ? (row.mediaId ? 'NEW' : 'VIEWED') : null,
    forwarded: row.forwarded,
    locked,
    openAt: row.openAt?.toISOString() ?? null,
    replyTo: replyTo && {
      id: replyTo.id,
      senderId: replyTo.senderId,
      text: quoteHidden ? '' : replyTo.text,
      mediaKind: !quoteHidden && replyTo.media ? toKind(replyTo.media.kind) : null,
    },
    createdAt: row.createdAt.toISOString(),
    readAt: row.readAt?.toISOString() ?? null,
    reactions: row.reactions,
  }
}

function toKind(kind: string) {
  return kind === 'AUDIO' ? 'AUDIO' : 'IMAGE'
}
