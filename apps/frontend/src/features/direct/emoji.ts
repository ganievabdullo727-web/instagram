// 011 · Direct · Dev 3 · Daler
export const reactionEmojis = ['❤️', '😂', '😮', '😢', '😡', '👍']

export const messageEmojis = [
  ...['😀', '😂', '🥰', '😍', '😘', '😎', '🤔', '😢', '😭', '😡', '😮', '😴'],
  ...['👍', '👎', '👏', '🙏', '💪', '👋', '❤️', '🔥', '🎉', '✨', '💯', '👀'],
]

// Паём танҳо як эмодзи бошад, калон ва бе фон мебарояд.
export function isSingleEmoji(text: string) {
  return /^\p{Extended_Pictographic}[\p{Emoji_Modifier}\ufe0f]*$/u.test(text)
}
