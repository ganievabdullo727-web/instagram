// 011 · Direct · Dev 3 · Daler
export const reactionEmojis = ['❤️', '😂', '😮', '😢', '😡', '👍']

export const messageEmojis = [
  ...['😀', '😂', '🥰', '😍', '😘', '😎', '🤔', '😢', '😭', '😡', '😮', '😴'],
  ...['👍', '👎', '👏', '🙏', '💪', '👋', '❤️', '🔥', '🎉', '✨', '💯', '👀'],
]

// Сообщение из одного эмодзи показываем крупно и без фона, как на снимке.
export function isSingleEmoji(text: string) {
  return /^\p{Extended_Pictographic}[\p{Emoji_Modifier}\ufe0f]*$/u.test(text)
}
