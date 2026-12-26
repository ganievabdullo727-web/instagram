import type { ErrorCode } from '@instagram/shared'
import { prisma } from '../../lib/prisma.js'
import { maxPhotoSize, maxSeconds, maxVideoSize } from '../media/media.files.js'
import { checkMedia } from '../media/media.service.js'

// Файл ба Story ё Reel мувофиқ аст: навъ, вазн ва дарозӣ.
export async function checkFile(
  userId: string,
  mediaId: string,
  purpose: 'STORY' | 'REEL',
): Promise<ErrorCode | undefined> {
  const code = await checkMedia(userId, [mediaId], purpose)
  if (code) return code
  const file = await prisma.media.findFirst({
    where: { id: mediaId, ownerId: userId, purpose },
    select: { kind: true, size: true, duration: true },
  })
  if (!file) return 'NOT_FOUND'
  if (file.kind === 'IMAGE' && purpose === 'STORY') {
    if (file.size > maxPhotoSize) return 'FILE_TOO_LARGE'
    return
  }
  if (file.kind !== 'VIDEO' || !file.duration || file.duration < 0) return 'FILE_TYPE'
  if (file.size > maxVideoSize) return 'FILE_TOO_LARGE'
  if (file.duration > maxSeconds[purpose] * 1000) return 'FILE_TOO_LONG'
}
