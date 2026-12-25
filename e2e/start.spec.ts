import { test, expect } from '@playwright/test'
import { registerForTest } from './session.js'
import type { HealthResponse } from '@instagram/shared'
test('Страница и сервер запускаются', async ({ page, request }, info) => {
  await registerForTest(page.request)
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Instagram' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('start.png') })
  const result = await request.get('http://127.0.0.1:4100/health')
  expect(result.ok()).toBe(true)
  expect(await result.json()).toEqual({ status: 'ok' } satisfies HealthResponse)
})
