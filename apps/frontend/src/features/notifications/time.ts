// 012 · Уведомления · Dev 3 · Daler
const minute = 60 * 1000
const hour = 60 * minute
const day = 24 * hour

// Сколько прошло времени, как на снимках: «3 мин.», «4 ч.», «1 дн.».
export function getTimeAgo(date: string, now: number) {
  const passed = now - new Date(date).getTime()
  if (passed < minute) return 'сейчас'
  if (passed < hour) return `${Math.floor(passed / minute)} мин.`
  if (passed < day) return `${Math.floor(passed / hour)} ч.`
  if (passed < 7 * day) return `${Math.floor(passed / day)} дн.`
  return `${Math.floor(passed / (7 * day))} нед.`
}

// Начало дня в часовом поясе зрителя. daysAgo — сколько дней назад, 012-AC10.
export function getDayStart(now: number, daysAgo = 0) {
  const date = new Date(now)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() - daysAgo).getTime()
}
