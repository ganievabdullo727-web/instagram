import axios from 'axios'
import { cookies } from 'next/headers'

// Запросы со страницы на сервере Next.js. Cookie пользователя передаём дальше.
export async function getServerApi() {
  const cookieStore = await cookies()
  return axios.create({
    baseURL: `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/api`,
    headers: { Cookie: cookieStore.toString() },
  })
}
