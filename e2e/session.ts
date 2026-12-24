import { randomUUID } from 'node:crypto'
import type { APIRequestContext } from '@playwright/test'

export async function registerForTest(request: APIRequestContext) {
  const username = 'qa' + randomUUID().replaceAll('-', '').slice(0, 18)
  const result = await request.post('/api/auth/register', {
    data: { username, email: username + '@example.test', fullName: 'Demo', password: randomUUID() },
  })
  if (result.status() !== 201)
    throw new Error('Регистрация для проверки не прошла: ' + result.status())
  return username
}
