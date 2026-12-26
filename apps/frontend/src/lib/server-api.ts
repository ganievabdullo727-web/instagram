import axios from 'axios'
import { cookies } from 'next/headers'

// Дархост аз саҳифаи сервер. Cookie-и одамро ба backend медиҳем.
export async function getServerApi() {
  const cookieStore = await cookies()
  return axios.create({
    baseURL: `${process.env.API_URL ?? 'http://127.0.0.1:4000'}/api`,
    headers: { Cookie: cookieStore.toString() },
  })
}
