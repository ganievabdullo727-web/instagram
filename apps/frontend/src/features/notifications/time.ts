// 012 · Уведомления · Dev 3 · Daler
import type { TranslateText } from '@/features/preferences/language'

const minute = 60 * 1000
const hour = 60 * minute
const day = 24 * hour

// Сколько прошло времени, как на снимках: «3 мин.», «4 ч.», «1 дн.».
export function getTimeAgo(date: string, now: number, t: TranslateText) {
  const passed = now - new Date(date).getTime()
  if (passed < minute) return t('сейчас')
  if (passed < hour) return t('{count} мин.', { count: Math.floor(passed / minute) })
  if (passed < day) return t('{count} ч.', { count: Math.floor(passed / hour) })
  if (passed < 7 * day) return t('{count} дн.', { count: Math.floor(passed / day) })
  return t('{count} нед.', { count: Math.floor(passed / (7 * day)) })
}

// Начало дня в часовом поясе зрителя. daysAgo — сколько дней назад, 012-AC10.
export function getDayStart(now: number, daysAgo = 0) {
  const date = new Date(now)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysAgo).getTime()
}
