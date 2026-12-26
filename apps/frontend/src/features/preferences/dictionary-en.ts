// 015 · Забон ва тема · Dev 3 · Daler
// Матни русӣ калид аст, қимат — тарҷумаи англисӣ. Тарҷума набошад, русӣ мемонад.
// {name} ва дигар қавсҳоро функсияи t иваз мекунад.
import { common } from './dictionary/common'
import { account } from './dictionary/account'
import { posts } from './dictionary/posts'
import { direct } from './dictionary/direct'
import { camera } from './dictionary/camera'
import { safety } from './dictionary/safety'

export const dictionaryEn: Record<string, string> = {
  ...common,
  ...account,
  ...posts,
  ...direct,
  ...camera,
  ...safety,
}
