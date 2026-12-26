import type { ErrorCode } from '@instagram/shared'
import * as argon2 from 'argon2'
import { prisma } from '../../lib/prisma.js'
import { removeStoredFile } from '../media/media.service.js'

// Аккаунт ва ҳамаи чизи он барои ҳамеша нест мешавад: пост, Reel, Story, паём, файл.
export async function removeUser(userId: string) {
  const files = await prisma.$transaction(
    async (tx) => {
      const files = await tx.media.findMany({
        where: { ownerId: userId },
        select: { fileName: true, purpose: true },
      })
      // Аввал он чизе, ки ба файл часпидааст, баъд худи файл: база тартиби дигарро намегузорад.
      await tx.post.deleteMany({ where: { authorId: userId } })
      await tx.reel.deleteMany({ where: { authorId: userId } })
      await tx.story.deleteMany({ where: { authorId: userId } })
      await tx.message.deleteMany({
        where: { OR: [{ senderId: userId }, { media: { ownerId: userId } }] },
      })
      await tx.media.deleteMany({ where: { ownerId: userId } })
      await tx.user.delete({ where: { id: userId } })
      return files
    },
    { timeout: 30_000 },
  )
  for (const el of files) await removeStoredFile(el)
}

// Худи одам аккаунташро нест мекунад. Парол дорад — парол, надорад — номашро менависад.
export async function deleteAccount(
  userId: string,
  input: { password?: string; username?: string },
): Promise<ErrorCode | undefined> {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { passwordHash: true, username: true },
  })
  if (!user) return 'NOT_FOUND'
  if (user.passwordHash) {
    if (!(await argon2.verify(user.passwordHash, input.password ?? ''))) return 'WRONG_PASSWORD'
  } else if (input.username !== user.username) return 'VALIDATION'
  await removeUser(userId)
}
