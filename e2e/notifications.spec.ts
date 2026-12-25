import { expect, test, type Page } from '@playwright/test'
import { registerForTest } from './session.js'

test.use({ locale: 'ru-RU' })

async function openProfileId(page: Page, username: string) {
  const response = await page.request.get('/api/profiles/' + username)
  return (await response.json()).id as string
}

test('[012-AC5] [012-AC7] [012-AC9] подписка появляется без обновления и отмечается один раз', async ({
  page,
  browser,
  baseURL,
}) => {
  const first = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  const second = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  try {
    const owner = await registerForTest(page.request)
    const reader = await registerForTest(first.request)
    const friend = await registerForTest(second.request)
    const id = await openProfileId(first, owner)
    await page.goto('/notifications')
    await expect(page.getByText('Действия с вашими публикациями')).toBeVisible()

    expect((await first.request.put('/api/follows/' + id)).status()).toBe(204)
    await expect(page.getByRole('link', { name: new RegExp(reader) })).toBeVisible({
      timeout: 5000,
    })
    await expect(page.getByRole('main').getByLabel('Непрочитанных: 1')).toBeVisible()
    expect((await second.request.put('/api/follows/' + id)).status()).toBe(204)
    await expect(page.getByRole('link', { name: new RegExp(friend) })).toBeVisible({
      timeout: 5000,
    })
    await expect(page.getByRole('region', { name: 'Сегодня' }).getByRole('article')).toHaveCount(2)

    const row = page.getByRole('article').filter({ hasText: reader })
    await row.getByRole('button', { name: 'Отметить прочитанным' }).click()
    await expect(page.getByRole('main').getByLabel('Непрочитанных: 1')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('main').getByLabel('Непрочитанных: 1')).toBeVisible()
    await expect(row.getByRole('button')).toHaveCount(0)
    await expect(page.getByRole('button', { name: 'Отметить прочитанным' })).toHaveCount(1)
    const width = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    expect(width).toBeLessThanOrEqual(0)
  } finally {
    await first.close()
    await second.close()
  }
})

test('[012-AC8] после разрыва связи пропущенная запись появляется один раз', async ({
  page,
  browser,
  baseURL,
}) => {
  const reader = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  try {
    const owner = await registerForTest(page.request)
    const name = await registerForTest(reader.request)
    const id = await openProfileId(reader, owner)
    await page.goto('/notifications')
    await expect(page.getByText('Действия с вашими публикациями')).toBeVisible()
    await page.context().setOffline(true)
    expect((await reader.request.put('/api/follows/' + id)).status()).toBe(204)
    await page.context().setOffline(false)
    await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible({
      timeout: 45_000,
    })
    await expect(page.getByRole('article')).toHaveCount(1)
    await expect(page.getByRole('main').getByLabel('Непрочитанных: 1')).toBeVisible()
  } finally {
    await reader.close()
  }
})
