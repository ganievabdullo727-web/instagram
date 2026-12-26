import type { Message } from '@instagram/shared'
import type { Language } from '@/features/preferences/language'

const hour = 60 * 60 * 1000

// Вақтро пеш аз паёми аввал ва баъди танаффуси зиёда аз як соат менависем.
export function needsTime(message: Message, previous?: Message) {
  if (!previous) return true
  return new Date(message.createdAt).getTime() - new Date(previous.createdAt).getTime() > hour
}

export function getTime(date: string, language: Language) {
  return new Date(date).toLocaleString(language, {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  })
}

// Барои майдони datetime-local: вақти ҳамин ҷо, мисол 2027-01-05T18:30.
export function getInputTime(date: Date) {
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16)
}
