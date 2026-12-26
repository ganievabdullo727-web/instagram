import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { prisma } from '../apps/backend/src/lib/prisma.js'

test('видео на фоне входа играет, администратор сразу попадает в админку', async ({ page }) => {
  const username = 'qa' + randomUUID().replaceAll('-', '').slice(0, 18)
  const password = randomUUID()
  const data = { username, email: username + '@example.test', fullName: 'Demo', password }
  expect((await page.request.post('/api/auth/register', { data })).status()).toBe(201)
  await prisma.user.update({ where: { username }, data: { role: 'ADMIN' } })
  await page.context().clearCookies()

  // Меҳмон сеанс надорад, вале видео ба ӯ низ бояд бирасад.
  await page.goto('/login')
  const time = () => page.locator('video').evaluate((el) => (el as HTMLVideoElement).currentTime)
  await expect.poll(time).toBeGreaterThan(0)

  await page.getByLabel('Имя пользователя или электронный адрес').fill(username)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL('/admin')
  await expect(page.getByRole('heading', { name: 'Панель администратора' })).toBeVisible()
  await prisma.user.delete({ where: { username } })
})
