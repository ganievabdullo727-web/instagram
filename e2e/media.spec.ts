import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

// Проверка идёт через адрес сайта, то есть через прокси Next.js.
test('[013-AC1][013-AC8][013-AC9] фото на границе размера видно автору и закрыто для другого', async ({
  page,
  playwright,
  baseURL,
}) => {
  await registerForTest(page.request)
  const headers = { 'Content-Type': 'image/png' }
  const photo = Buffer.concat([png, Buffer.alloc(10_000_000 - png.length)])
  const uploaded = await page.request.post('/api/media?purpose=POST', { headers, data: photo })
  expect(uploaded.status()).toBe(201)
  const { mediaId } = await uploaded.json()

  const tooLarge = Buffer.concat([photo, Buffer.alloc(1)])
  const refused = await page.request.post('/api/media?purpose=POST', { headers, data: tooLarge })
  expect(refused.status()).toBe(413)
  expect(await refused.json()).toEqual({ code: 'FILE_TOO_LARGE' })

  await page.goto('/api/media/' + mediaId)
  const width = await page.locator('img').evaluate((el: HTMLImageElement) => el.naturalWidth)
  expect(width).toBe(1)

  const other = await playwright.request.newContext({ baseURL })
  await registerForTest(other)
  expect((await other.get('/api/media/' + mediaId)).status()).toBe(404)
  await other.dispose()
})
