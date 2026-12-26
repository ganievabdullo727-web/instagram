import type { Message } from '@instagram/shared'
import type { TranslateText } from '@/features/preferences/language'

// Як сатри кӯтоҳ дар бораи паём: барои рӯйхати чатҳо ва ҷавобҳо.
export function getPreview(message: Message, t: TranslateText) {
  if (message.locked) return t('Капсула времени')
  if (message.snapshot) return t('Моментальный снимок')
  if (message.text) return message.text
  if (message.mediaKind === 'IMAGE') return t('Фото')
  if (message.mediaKind === 'AUDIO') return t('Голосовое сообщение')
  if (message.reelId) return t('Видео Reels')
  if (message.storyId) return t('История')
  return t('Публикация')
}
