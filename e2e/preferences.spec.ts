import { expect, test, type Page } from '@playwright/test'
import { registerForTest } from './session.js'

const preferences = '/settings/preferences'

function background(page: Page) {
  return page.evaluate(() => getComputedStyle(document.body).backgroundColor)
}

const light = 'rgb(255, 255, 255)'
const dark = 'rgb(0, 0, 0)'

test('[015-AC1] [015-AC2] первый язык берётся из браузера', async ({ browser, baseURL }) => {
  for (const [locale, title, language] of [
    ['ru-RU', 'Язык и тема', 'ru'],
    ['en-US', 'Language and theme', 'en'],
    ['fr-FR', 'Язык и тема', 'ru'],
  ]) {
    const context = await browser.newContext({ baseURL, locale })
    const page = await context.newPage()
    await registerForTest(page.request)
    await page.goto(preferences)
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', language)
    await context.close()
  }
})

test('[015-AC3] [015-AC4] ручной язык меняет экран, форму и ошибку и переживает смену браузера', async ({
  browser,
  baseURL,
  page: like,
}) => {
  const viewport = like.viewportSize()
  const context = await browser.newContext({ baseURL, viewport, locale: 'ru-RU' })
  const page = await context.newPage()
  const friend = await browser.newContext({ baseURL })
  try {
    await registerForTest(page.request)
    const name = await registerForTest(friend.request)
    const { id } = await (await page.request.get('/api/profiles/' + name)).json()
    const chat = await (await page.request.post('/api/direct', { data: { userId: id } })).json()
    // Текст пользователя совпадает со словом из словаря и всё равно не переводится.
    await page.request.post('/api/direct/' + chat.id + '/messages', { data: { text: 'Удалить' } })

    await page.goto(preferences)
    await page.waitForLoadState('networkidle')
    await page.getByRole('radio', { name: 'English' }).click()
    await expect(page.getByRole('heading', { name: 'Language and theme' })).toBeVisible()
    await expect(page.getByRole('radio', { name: 'Same as device' })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')

    await page.goto('/direct/' + chat.id)
    await expect(page.getByPlaceholder('Message…')).toBeVisible()
    await expect(page.getByRole('article').getByText('Удалить', { exact: true })).toBeVisible()
    await page.route('**/messages', (route) =>
      route.request().method() === 'POST'
        ? route.fulfill({ status: 500, json: { code: 'SERVER_ERROR' } })
        : route.continue(),
    )
    await expect(async () => {
      await page.getByRole('textbox', { name: 'Message' }).fill('Hi')
      await page.getByRole('button', { name: 'Send', exact: true }).click({ timeout: 1000 })
    }).toPass({ timeout: 10_000 })
    await expect(page.getByText('Something went wrong. Please try again.')).toBeVisible()
    await page.goto('/notifications')
    await expect(page.getByText('Activity on your posts')).toBeVisible()

    // Новый запуск с другим языком браузера и прежними настройками.
    const storageState = await context.storageState()
    const again = await browser.newContext({ baseURL, locale: 'fr-FR', storageState })
    const reopened = await again.newPage()
    await reopened.goto(preferences)
    await expect(reopened.getByRole('radio', { name: 'English' })).toBeChecked()
    await reopened.waitForLoadState('networkidle')
    await reopened.getByRole('radio', { name: 'Русский' }).click()
    await expect(reopened.getByRole('heading', { name: 'Язык и тема' })).toBeVisible()
    await reopened.goto('/direct/' + chat.id)
    await expect(reopened.getByPlaceholder('Напишите сообщение…')).toBeVisible()
    await again.close()
  } finally {
    await context.close()
    await friend.close()
  }
})

test('[015-AC5] [015-AC6] [015-AC7] ручная и системная темы, обе настройки независимы', async ({
  browser,
  baseURL,
  page: like,
}) => {
  const viewport = like.viewportSize()
  const context = await browser.newContext({ baseURL, viewport, locale: 'ru-RU' })
  const page = await context.newPage()
  try {
    await registerForTest(page.request)
    await page.emulateMedia({ colorScheme: 'light' })
    await page.goto(preferences)
    await expect(page.getByRole('radio', { name: 'Как на устройстве' })).toBeChecked()
    await expect.poll(() => background(page)).toBe(light)

    await page.getByRole('radio', { name: 'Тёмная' }).click()
    await expect.poll(() => background(page)).toBe(dark)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.getByRole('radio', { name: 'Светлая' }).click()
    await expect.poll(() => background(page)).toBe(light)
    await page.emulateMedia({ colorScheme: 'light' })
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Светлая' })).toBeChecked()
    expect(await background(page)).toBe(light)

    // Смена только языка не трогает тему.
    await page.waitForLoadState('networkidle')
    await page.getByRole('radio', { name: 'English' }).click()
    await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked()
    await page.reload()
    await expect(page.getByRole('radio', { name: 'English' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'Light' })).toBeChecked()

    // Системный режим сохраняется именно как системный и следует за устройством.
    await page.getByRole('radio', { name: 'Same as device' }).click()
    await expect.poll(() => background(page)).toBe(dark)
    await page.emulateMedia({ colorScheme: 'light' })
    await expect.poll(() => background(page)).toBe(light)
    await page.reload()
    await expect(page.getByRole('radio', { name: 'Same as device' })).toBeChecked()
    await expect(page.getByRole('radio', { name: 'English' })).toBeChecked()
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect.poll(() => background(page)).toBe(dark)
    const width = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(width).toBeLessThanOrEqual(0)
  } finally {
    await context.close()
  }
})
