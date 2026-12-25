import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test('[002-AC1] [002-AC3] настройки после перезагрузки и отказ при занятом имени', async ({
  page,
  browser,
  baseURL,
}) => {
  const other = await browser.newContext({ baseURL })
  const taken = await registerForTest(other.request)
  await other.close()
  const username = await registerForTest(page.request)
  const renamed = username + 'new'
  await page.goto('/settings/profile', { waitUntil: 'networkidle' })
  await expect(page.getByLabel('Имя пользователя', { exact: true })).toHaveValue(username)
  const fields = [
    { name: 'Имя пользователя', value: renamed },
    { name: 'Имя и фамилия', value: 'Demo User' },
    { name: 'Сайт', value: 'https://example.test/about' },
    { name: 'О себе', value: 'Путешествия' },
  ]
  for (const el of fields) await page.getByLabel(el.name, { exact: true }).fill(el.value)
  const gender = page.getByLabel('Пол', { exact: true })
  await gender.click()
  await page.getByRole('menuitem', { name: 'Женский' }).click()
  const save = page.getByRole('button', { name: 'Сохранить', exact: true })
  const saved = page.waitForResponse(
    (el) => el.url().endsWith('/api/me/profile') && el.request().method() === 'PATCH',
  )
  await save.click()
  expect((await saved).status()).toBe(204)
  await expect(page).toHaveURL('/profile/' + renamed)
  await expect(page.getByRole('heading', { name: renamed, exact: true })).toBeVisible()
  await page.goto('/settings/profile')
  for (const el of fields)
    await expect(page.getByLabel(el.name, { exact: true })).toHaveValue(el.value)
  await expect(gender).toHaveText('Женский')
  const name = page.getByLabel('Имя пользователя', { exact: true })
  await name.fill(taken)
  await save.click()
  await expect(page.getByText('Это имя уже занято.')).toBeVisible()
  await expect(page).toHaveURL('/settings/profile')
  await expect(name).toHaveValue(taken)
  await page.reload()
  await expect(name).toHaveValue(renamed)
})

test('[002-AC1] приватность сохраняется через 003', async ({ page }) => {
  const username = await registerForTest(page.request)
  await page.goto('/settings/profile')
  const privacy = page.getByRole('switch', { name: 'Закрытый аккаунт' })
  await privacy.click()
  const response = page.waitForResponse(
    (el) => el.url().endsWith('/api/me/profile') && el.request().method() === 'PATCH',
  )
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  const result = await response
  expect(result.status()).toBe(204)
  await expect(page).toHaveURL('/profile/' + username)
  await page.goto('/settings/profile')
  await expect(privacy).toBeChecked()
})

test('[002-AC1] фото профиля сохраняется через 013', async ({ page }) => {
  const username = await registerForTest(page.request)
  await page.goto('/settings/profile')
  const image = await page.getByRole('heading', { name: 'Редактирование профиля' }).screenshot()
  await page
    .getByLabel('Новое фото')
    .setInputFiles({ name: 'demo.png', mimeType: 'image/png', buffer: image })
  const response = page.waitForResponse(
    (el) => el.url().includes('/api/media?purpose=AVATAR') && el.request().method() === 'POST',
  )
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  const result = await response
  expect(result.ok()).toBe(true)
  const media = await result.json()
  await expect(page).toHaveURL('/profile/' + username)
  await page.goto('/settings/profile')
  await expect(page.getByRole('img', { name: 'Фото профиля' })).toHaveAttribute(
    'src',
    '/api/media/' + media.mediaId,
  )
})
