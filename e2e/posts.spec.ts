import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test.beforeEach(async ({ page }) => {
  await registerForTest(page.request)
})

test('[006-AC4] ошибка добавления файла блокирует переход до исправления', async ({ page }) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const file = { name: 'photo.png', mimeType: 'image/png', buffer: await page.screenshot() }
  const input = dialog.locator('input[type=file]')
  let uploads = 0
  await page.route('**/api/media?purpose=POST', async (route) => {
    uploads++
    if (uploads === 3) return route.fulfill({ status: 415, json: { code: 'FILE_TYPE' } })
    await route.fulfill({ status: 201, json: { mediaId: 'image-' + uploads, kind: 'IMAGE' } })
  })
  await page.route('**/api/media/image-*', (route) =>
    route.fulfill({ contentType: file.mimeType, body: file.buffer }),
  )

  await input.setInputFiles(file)
  const next = dialog.getByRole('button', { name: 'Далее' })
  await expect(next).toBeEnabled()
  await input.setInputFiles([
    { ...file, name: 'second.png' },
    { ...file, name: 'bad.png' },
  ])
  await expect(dialog.getByRole('alert')).toContainText('bad.png')
  await expect(next).toHaveCount(0)
  await expect(dialog.getByRole('img', { name: 'photo.png' })).toHaveCount(0)

  await input.setInputFiles({ ...file, name: 'retry.png' })
  await expect(next).toBeEnabled()
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await next.click()
  await expect(dialog.getByRole('textbox', { name: 'Описание' })).toBeVisible()
})

test('[006-AC13] отмена выхода сохраняет выбранный файл и описание', async ({ page }, info) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 3000 })
  await expect(page.getByRole('heading', { name: 'Создание публикации' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('create.png') })

  const file = await page.screenshot()
  await page.locator('input[type=file]').setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: file,
  })
  await page.getByRole('button', { name: 'Далее' }).click()
  const caption = page.getByRole('textbox', { name: 'Описание' })
  await caption.fill('Тестовая подпись')
  await page.keyboard.press('Escape')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Отмена' }).click()
  await expect(caption).toHaveValue('Тестовая подпись')
  await expect(dialog.getByRole('img', { name: 'photo.png' })).toBeVisible()
})
