// 015 · Язык и тема · Dev 3 · Daler
import { dictionaryEn } from './dictionary-en'

export type Language = 'ru' | 'en'
export type TextValues = Record<string, string | number>
export type TranslateText = (text: string, values?: TextValues) => string

export const languageCookie = 'language'

// Ручной выбор важнее языка браузера. Из браузера берётся только первый, основной язык:
// неподдерживаемый открывает русский интерфейс, даже если английский указан запасным, 015-AC2.
export function pickLanguage(saved?: string, accepted?: string | null): Language {
  if (saved === 'ru' || saved === 'en') return saved
  const main = (accepted ?? '').split(',')[0].trim().toLowerCase()
  return main.split('-')[0] === 'en' ? 'en' : 'ru'
}

// Значения подставляются после перевода, поэтому имена и сообщения людей не переводятся.
export function translate(language: Language, text: string, values: TextValues = {}) {
  let result = language === 'en' ? (dictionaryEn[text] ?? text) : text
  for (const key of Object.keys(values)) {
    result = result.split(`{${key}}`).join(String(values[key]))
  }
  return result
}
