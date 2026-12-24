import { expect, test } from '@playwright/test'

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
