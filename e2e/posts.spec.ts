import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test.beforeEach(async ({ page }) => {
  await registerForTest(page.request)
})

test('[006-AC1][006-AC4] после отказа 013 можно опубликовать одно фото без описания', async ({
  page,
}) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const input = dialog.locator('input[type=file]')
  const photo = { name: 'photo.png', mimeType: 'image/png', buffer: await page.screenshot() }
  await input.setInputFiles([photo, { ...photo, name: 'bad.png', buffer: Buffer.from('bad') }])
  await expect(dialog.getByRole('alert')).toContainText('bad.png')
  const next = dialog.getByRole('button', { name: 'Далее' })
  await expect(next).toHaveCount(0)

  await input.setInputFiles(photo)
  await next.click()
  await dialog.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/p\/[^/]+$/)
  const files = page.getByRole('group', { name: 'Файлы публикации' })
  await expect(files.getByRole('img')).toHaveCount(1)
  await expect(files.getByRole('status')).toHaveCount(0)
})

test('[006-AC2] порядок фото из 013 после перезагрузки', async ({ page }, info) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  const title = dialog.getByRole('heading', { name: 'Создание публикации' })
  await expect(title).toBeVisible()
  const first = await page.screenshot()
  const second = await title.screenshot()
  const upload = page.waitForResponse(
    (el) => el.url().includes('/api/media?purpose=POST') && el.request().method() === 'POST',
  )
  await dialog.locator('input[type=file]').setInputFiles([
    { name: 'page.png', mimeType: 'image/png', buffer: first },
    { name: 'title.png', mimeType: 'image/png', buffer: second },
  ])
  expect((await upload).status()).toBe(201)
  await dialog.getByRole('button', { name: 'Далее' }).click()
  const caption = 'Два фото по порядку'
  await dialog.getByRole('textbox', { name: 'Описание' }).fill(caption)
  await dialog.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/p\/[^/]+$/)
  await page.reload()

  const post = page.getByRole('article')
  await expect(post.getByText(caption)).toBeVisible()
  const files = post.getByRole('group', { name: 'Файлы публикации' })
  await expect(files.getByRole('img', { name: caption })).toHaveCount(2)
  await files.getByRole('button', { name: 'Следующий файл' }).click()
  await expect(files.getByRole('status')).toHaveCount(0)
  expect(await files.evaluate((el) => el.scrollLeft > 0)).toBe(true)
  await page.screenshot({ path: info.outputPath('post.png') })
  const heights = await files.evaluate((el) =>
    Array.from(el.querySelectorAll('img')).map((item) => item.naturalHeight),
  )
  expect(heights[0]).toBeGreaterThan(heights[1])
  expect(heights[1]).toBeGreaterThan(0)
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
