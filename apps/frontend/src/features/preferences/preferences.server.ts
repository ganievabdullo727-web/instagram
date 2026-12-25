// 015 · Язык и тема · Dev 3 · Daler
// Язык для страниц на сервере Next.js.
import { cookies, headers } from 'next/headers'
import { languageCookie, pickLanguage, translate, type TextValues } from './language'

export async function getLanguage() {
  const saved = (await cookies()).get(languageCookie)?.value
  return pickLanguage(saved, (await headers()).get('accept-language'))
}

// В серверном компоненте: const t = await getText()
export async function getText() {
  const language = await getLanguage()
  return (text: string, values?: TextValues) => translate(language, text, values)
}
