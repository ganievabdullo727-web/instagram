import { toast } from 'sonner'
import type { ErrorCode, SendMessageInput } from '@instagram/shared'
import { forwardMessage, sendMessage } from '@/features/direct/direct.api'

// Чиро мефиристем: пост, Reel, Story ё паёми дигарро.
export type ShareContent =
  { postId: string } | { reelId: string } | { storyId: string } | { messageId: string }

export async function sendContent(
  conversationId: string,
  content: ShareContent,
): Promise<ErrorCode | undefined> {
  if ('messageId' in content) return forwardMessage(content.messageId, conversationId)
  const input: SendMessageInput = content
  const result = await sendMessage(conversationId, input)
  if (typeof result === 'string') return result
}

// Линкро нусха мекунем. Браузер намонад, худи линкро бармегардонем: одам дастӣ мегирад.
export async function copyLink(path: string) {
  const link = window.location.origin + path
  try {
    await navigator.clipboard.writeText(link)
    toast.success('Ссылка скопирована')
  } catch {
    return link
  }
}
