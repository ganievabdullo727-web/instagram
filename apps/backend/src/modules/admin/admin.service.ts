import type {
  AdminReport,
  AdminReportPage,
  AdminStats,
  AdminUserPage,
  ErrorCode,
} from '@instagram/shared'
import { makeCursor, olderThan } from '../../lib/cursor.js'
import { prisma } from '../../lib/prisma.js'
import { userCard } from '../../lib/user-card.js'
import { removeUser } from '../account/delete-account.service.js'
import { removeStoredFile } from '../media/media.service.js'

const pageSize = 20
const day = 24 * 60 * 60 * 1000

export async function isAdmin(userId: string) {
  const user = await prisma.user.findFirst({ where: { id: userId, role: 'ADMIN' } })
  return user !== null
}

export async function getStats(): Promise<AdminStats> {
  const week = { gt: new Date(Date.now() - 7 * day) }
  return {
    users: await prisma.user.count(),
    newUsers: await prisma.user.count({ where: { createdAt: week } }),
    bannedUsers: await prisma.user.count({ where: { bannedAt: { not: null } } }),
    posts: await prisma.post.count(),
    reels: await prisma.reel.count(),
    stories: await prisma.story.count({
      where: { createdAt: { gt: new Date(Date.now() - day) } },
    }),
    openReports: await prisma.report.count({ where: { closedAt: null } }),
  }
}

export async function getUsers(text: string, cursor?: string): Promise<AdminUserPage> {
  const contains = { contains: text.replace(/[\\%_]/g, '\\$&'), mode: 'insensitive' as const }
  const rows = await prisma.user.findMany({
    where: {
      AND: [
        text ? { OR: [{ username: contains }, { fullName: contains }] } : {},
        olderThan(cursor),
      ],
    },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    select: {
      ...userCard,
      role: true,
      bannedAt: true,
      createdAt: true,
      _count: { select: { posts: true, reels: true, reportsAboutMe: true } },
    },
  })
  return {
    items: rows.slice(0, pageSize).map(({ _count, bannedAt, createdAt, ...user }) => ({
      ...user,
      banned: bannedAt !== null,
      createdAt: createdAt.toISOString(),
      postCount: _count.posts,
      reelCount: _count.reels,
      reportCount: _count.reportsAboutMe,
    })),
    nextCursor: rows.length > pageSize ? makeCursor(rows[pageSize - 1]) : null,
  }
}

// Ба админи дигар ва ба худам даст намерасонам: вагарна панел бе админ монда метавонад.
async function findPerson(userId: string) {
  return prisma.user.findFirst({ where: { id: userId, role: 'USER' }, select: { id: true } })
}

// Бастан: одам дарҳол аз ҳамаи браузерҳо мебарояд ва чизаш дигар намоён нест.
export async function setBan(userId: string, banned: boolean): Promise<ErrorCode | undefined> {
  if (!(await findPerson(userId))) return 'NOT_FOUND'
  await prisma.user.update({
    where: { id: userId },
    data: { bannedAt: banned ? new Date() : null },
  })
  if (banned) await prisma.session.deleteMany({ where: { userId } })
}

export async function deleteUser(userId: string): Promise<ErrorCode | undefined> {
  if (!(await findPerson(userId))) return 'NOT_FOUND'
  await removeUser(userId)
}

export async function getReports(closed: boolean, cursor?: string): Promise<AdminReportPage> {
  const file = { select: { mediaId: true, caption: true } }
  const rows = await prisma.report.findMany({
    where: { closedAt: closed ? { not: null } : null, ...olderThan(cursor) },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: pageSize + 1,
    include: {
      reporter: { select: userCard },
      user: { select: userCard },
      post: {
        select: {
          caption: true,
          media: { select: { mediaId: true }, orderBy: { position: 'asc' }, take: 1 },
        },
      },
      reel: file,
      story: { select: { mediaId: true } },
      comment: { select: { text: true } },
    },
  })
  const items = rows.slice(0, pageSize).map((el): AdminReport => {
    const { post, reel, story, comment } = el
    let type: AdminReport['type'] = 'USER'
    if (post) type = 'POST'
    if (reel) type = 'REEL'
    if (story) type = 'STORY'
    if (comment) type = 'COMMENT'
    return {
      id: el.id,
      type,
      reason: el.reason,
      text: el.text,
      createdAt: el.createdAt.toISOString(),
      closed: el.closedAt !== null,
      reporter: el.reporter,
      user: el.user,
      mediaId: post?.media[0]?.mediaId ?? reel?.mediaId ?? story?.mediaId ?? null,
      content: post?.caption ?? reel?.caption ?? comment?.text ?? '',
    }
  })
  const nextCursor = rows.length > pageSize ? makeCursor(rows[pageSize - 1]) : null
  return { items, nextCursor }
}

// Жалобаро мебандем. remove — пост, Reel, Story ё комментарийро ҳам нест мекунем.
export async function closeReport(
  reportId: string,
  remove: boolean,
): Promise<ErrorCode | undefined> {
  const report = await prisma.report.findUnique({ where: { id: reportId } })
  if (!report) return 'NOT_FOUND'
  const { postId, reelId, storyId, commentId } = report
  const files = await prisma.$transaction(async (tx) => {
    // Ҳамаи жалобаҳо ба ҳамин чиз якбора пӯшида мешаванд.
    await tx.report.updateMany({
      where: { userId: report.userId, postId, reelId, storyId, commentId, closedAt: null },
      data: { closedAt: new Date() },
    })
    if (!remove) return []
    const media = await tx.media.findMany({
      where: {
        OR: [
          ...(postId ? [{ postMedia: { postId } }] : []),
          ...(reelId ? [{ reel: { id: reelId } }] : []),
          ...(storyId ? [{ story: { id: storyId } }] : []),
        ],
      },
      select: { id: true, fileName: true, purpose: true },
    })
    if (postId) await tx.post.deleteMany({ where: { id: postId } })
    if (reelId) await tx.reel.deleteMany({ where: { id: reelId } })
    if (storyId) await tx.story.deleteMany({ where: { id: storyId } })
    if (commentId) await tx.comment.deleteMany({ where: { id: commentId } })
    await tx.media.deleteMany({ where: { id: { in: media.map((el) => el.id) } } })
    return media
  })
  for (const el of files) await removeStoredFile(el)
}
