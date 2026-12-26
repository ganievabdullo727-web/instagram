// 015 · Забон ва тема · Dev 3 · Daler
import { dictionaryEn } from './dictionary-en'

export type Language = 'ru' | 'en'
export type TextValues = Record<string, string | number>
export type TranslateText = (text: string, values?: TextValues) => string

export const languageCookie = 'language'

// Интихоби худи одам муҳимтар аст. Аз браузер танҳо забони якумашро мегирем:
// мо онро надошта бошем, русӣ мекушоем, 015-AC2.
export function pickLanguage(saved?: string, accepted?: string | null): Language {
  if (saved === 'ru' || saved === 'en') return saved
  const main = (accepted ?? '').split(',')[0].trim().toLowerCase()
  return main.split('-')[0] === 'en' ? 'en' : 'ru'
}

// Қиматҳо баъди тарҷума гузошта мешаванд, барои ҳамин ном ва паёми одамон тарҷума намешавад.
export function translate(language: Language, text: string, values: TextValues = {}) {
  let result = language === 'en' ? (dictionaryEn[text] ?? text) : text
  for (const key of Object.keys(values)) {
    result = result.split(`{${key}}`).join(String(values[key]))
  }
  return result
}
