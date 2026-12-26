// Гурӯҳҳо: дархостҳо аз браузер.
import type { Conversation, ErrorCode } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

// Сатр — рамзи хато, объект — гурӯҳи нав.
export async function createGroup(
  title: string,
  userIds: string[],
): Promise<Conversation | ErrorCode> {
  try {
    const { data } = await api.post<Conversation>('/groups', { title, userIds })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function renameGroup(groupId: string, title: string): Promise<ErrorCode | undefined> {
  try {
    await api.patch(`/groups/${groupId}`, { title })
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function addMembers(
  groupId: string,
  userIds: string[],
): Promise<ErrorCode | undefined> {
  try {
    await api.post(`/groups/${groupId}/members`, { userIds })
  } catch (error) {
    return getErrorCode(error)
  }
}

// Худамро нест кунам — аз гурӯҳ мебароям.
export async function removeMember(
  groupId: string,
  userId: string,
): Promise<ErrorCode | undefined> {
  try {
    await api.delete(`/groups/${groupId}/members/${userId}`)
  } catch (error) {
    return getErrorCode(error)
  }
}
