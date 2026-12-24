import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test('[002-AC1] [002-AC3] настройки после перезагрузки и отказ при занятом имени', async ({
  page,
  playwright,
  baseURL,
}) => {
  const other = await playwright.request.newContext({ baseURL })
  const taken = await registerForTest(other)
  await other.dispose()
  const username = await registerForTest(page.request)
  const renamed = username + 'new'
  await page.goto('/settings/profile')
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
  await save.click()
  await expect(page.getByText('Сохранено', { exact: true })).toBeVisible()
  await page.reload()
  for (const el of fields)
    await expect(page.getByLabel(el.name, { exact: true })).toHaveValue(el.value)
  await expect(gender).toHaveText('Женский')
  const name = page.getByLabel('Имя пользователя', { exact: true })
  await name.fill(taken)
  await save.click()
  await expect(page.getByText('Это имя уже занято.')).toBeVisible()
  await expect(name).toHaveValue(taken)
  await page.reload()
  await expect(name).toHaveValue(renamed)
})

test('[002-AC1] приватность сохраняется через 003', async ({ page }) => {
  await registerForTest(page.request)
  await page.goto('/settings/profile')
  const privacy = page.getByRole('switch', { name: 'Закрытый аккаунт' })
  await privacy.click()
  const response = page.waitForResponse(
    (el) => el.url().endsWith('/api/me/profile') && el.request().method() === 'PATCH',
  )
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  const result = await response
  if (result.status() === 501) {
    expect((await result.json()).code).toBe('NOT_READY')
    await expect(page.getByText('Эта функция ещё не готова.')).toBeVisible()
    test.fixme(true, '003 changePrivacy возвращает NOT_READY')
  }
  expect(result.status()).toBe(204)
  await page.reload()
  await expect(privacy).toBeChecked()
})

test('[002-AC1] фото профиля сохраняется через 013', async ({ page }) => {
  await registerForTest(page.request)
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
  if (result.status() === 501) {
    expect((await result.json()).code).toBe('NOT_READY')
    await expect(page.getByText('Эта функция ещё не готова.')).toBeVisible()
    test.fixme(true, '013 saveMedia возвращает NOT_READY')
  }
  expect(result.ok()).toBe(true)
  const media = await result.json()
  await expect(page.getByText('Сохранено', { exact: true })).toBeVisible()
  await page.reload()
  await expect(page.getByRole('img', { name: 'Фото профиля' })).toHaveAttribute(
    'src',
    '/api/media/' + media.mediaId,
  )
})
