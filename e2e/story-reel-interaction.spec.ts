import { readFile } from 'node:fs/promises'
import { expect, test, type APIRequestContext } from '@playwright/test'
import { registerForTest } from './session.js'

async function publishVideo(request: APIRequestContext, purpose: 'STORY' | 'REEL', caption = '') {
  const file = await request.post('/api/media?purpose=' + purpose, {
    data: await readFile(new URL('./007-video.mp4', import.meta.url)),
    headers: { 'Content-Type': 'video/mp4' },
  })
  expect(file.status()).toBe(201)
  const endpoint = purpose === 'STORY' ? '/api/stories' : '/api/reels'
  const { mediaId } = await file.json()
  const data = purpose === 'STORY' ? { mediaId } : { mediaId, caption }
  const result = await request.post(endpoint, { data })
  expect(result.status()).toBe(201)
  const { id } = await result.json()
  return { id, mediaId, endpoint }
}

test('[009-AC1][009-AC12] видно загрузку вокруг аватара выбранной видеоистории', async ({
  page,
  playwright,
  baseURL,
}) => {
  const author = await playwright.request.newContext({ baseURL })
  const username = await registerForTest(author)
  await registerForTest(page.request)
  const story = await publishVideo(author, 'STORY')
  try {
    const { id } = await (await author.get('/api/auth/me')).json()
    expect((await page.request.put('/api/follows/' + id)).ok()).toBe(true)
    const path = '/stories/' + username
    let unblock = () => {}
    const release = new Promise<void>((resolve) => {
      unblock = resolve
    })
    await page.route(
      (url) => url.pathname === path,
      async (route) => {
        await release
        await route.continue()
      },
    )
    await page.goto('/')
    const link = page.getByRole('link', { name: 'Новая история ' + username })
    await link.click()
    try {
      await expect(link).toHaveAttribute('aria-busy', 'true', { timeout: 2500 })
    } finally {
      unblock()
    }
    await expect(page).toHaveURL(path)
    await expect
      .poll(() => page.locator('video').evaluate((el: HTMLVideoElement) => el.currentTime))
      .toBeGreaterThan(0)
  } finally {
    await author.delete(story.endpoint + '/' + story.id)
    await author.dispose()
  }
})

test('[009-AC1] Reels играет по одному, переключается прокруткой и остаётся открыт', async ({
  page,
}) => {
  await registerForTest(page.request)
  const second = await publishVideo(page.request, 'REEL', 'Второй тестовый ролик')
  const first = await publishVideo(page.request, 'REEL', 'Первый тестовый ролик')
  try {
    await page.goto('/reels')
    const videos = page.getByRole('region', { name: 'Reels' }).locator('video')
    const firstVideo = videos.first()
    await expect(firstVideo).toHaveAttribute('src', '/api/media/' + first.mediaId)
    await expect
      .poll(() => firstVideo.evaluate((el: HTMLVideoElement) => el.currentTime))
      .toBeGreaterThan(0)
    await expect(firstVideo).toHaveJSProperty('loop', true)
    const secondVideo = videos.nth(1)
    await expect(secondVideo).toHaveAttribute('src', '/api/media/' + second.mediaId)
    await expect(secondVideo).toHaveJSProperty('paused', true)
    await secondVideo.scrollIntoViewIfNeeded()
    await expect(firstVideo).toHaveJSProperty('paused', true)
    await expect
      .poll(() => secondVideo.evaluate((el: HTMLVideoElement) => el.currentTime))
      .toBeGreaterThan(0)
    await expect(page).toHaveURL('/reels')

    const permalink = '/reels/' + second.id
    await page.goto(permalink)
    const directVideo = page.locator('video')
    await expect
      .poll(() => directVideo.evaluate((el: HTMLVideoElement) => el.currentTime))
      .toBeGreaterThan(0)
    await expect(directVideo).toHaveJSProperty('loop', true)
    await expect(page).toHaveURL(permalink)
    await page.getByRole('link', { name: 'Все Reels' }).click()
    await expect(page).toHaveURL('/reels')
  } finally {
    await page.request.delete(first.endpoint + '/' + first.id)
    await page.request.delete(second.endpoint + '/' + second.id)
  }
})
