import { expect, test, type APIRequestContext, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { prisma } from '../apps/backend/src/lib/prisma.js'
import { registerForTest } from './session.js'

test.use({ locale: 'ru-RU' })

async function photo(page: Page) {
  await page.evaluate(() => {
    document.body.style.background =
      'radial-gradient(circle at 60% 28%, #fff4bd, #d77d58 15%, #484878 55%, #182131)'
  })
  return { name: 'photo.png', mimeType: 'image/png', buffer: await page.screenshot() }
}

async function story(request: APIRequestContext, image: Buffer) {
  const file = await request.post('/api/media?purpose=STORY', {
    data: image,
    headers: { 'Content-Type': 'image/png' },
  })
  expect(file.status()).toBe(201)
  const result = await request.post('/api/stories', {
    data: { mediaId: (await file.json()).mediaId },
  })
  expect(result.status()).toBe(201)
  return result.json()
}

async function uploadVideo(page: Page, purpose: 'STORY' | 'REEL') {
  const buffer = await readFile(new URL('./007-video.mp4', import.meta.url))
  const upload = page.waitForResponse(
    (el) => el.url().includes('/api/media?purpose=' + purpose) && el.request().method() === 'POST',
  )
  await page.getByLabel('Выбрать файлы').setInputFiles({
    name: 'clip.mp4',
    mimeType: 'video/mp4',
    buffer,
  })
  const response = await upload
  expect(response.status()).toBe(201)
  const file = await response.json()
  expect(file.kind).toBe('VIDEO')
  const media = await page.request.get('/api/media/' + file.mediaId, {
    headers: { Range: 'bytes=0-15' },
  })
  expect(media.status()).toBe(206)
  expect(await media.body()).toEqual(buffer.subarray(0, 16))
}

test('[009-AC1][009-AC9][009-AC13] создание фото и видео, удержание и переход', async ({
  page,
}, info) => {
  const username = await registerForTest(page.request)
  const file = await photo(page)
  await page.goto('/create/story')
  await expect(page.getByLabel('Выбрать файлы')).toBeAttached()
  await page.screenshot({ path: info.outputPath('create.png') })
  await page.getByLabel('Выбрать файлы').setInputFiles(file)
  const publish = page.getByRole('button', { name: 'Поделиться' })
  await publish.click()
  await expect(page).toHaveURL('/stories/' + username)
  await expect(page.getByRole('img', { name: 'История' })).toBeVisible()
  await page.goto('/create/story')
  await uploadVideo(page, 'STORY')
  await publish.click()
  await expect(page).toHaveURL('/stories/' + username)
  const progress = page.getByRole('progressbar').first()
  await expect(page.getByRole('progressbar')).toHaveCount(2)
  await expect(progress).not.toHaveAttribute('aria-valuenow', '0')
  const surface = page.getByRole('img', { name: 'История' })
  const mobile = info.project.name === 'mobile'
  const touch = { pointerType: 'touch', isPrimary: true, pointerId: 1 }
  if (mobile) await surface.dispatchEvent('pointerdown', touch)
  else {
    await surface.hover()
    await page.mouse.down()
  }
  await expect(page.getByRole('button', { name: 'Продолжить' })).toBeVisible()
  const value = await progress.getAttribute('aria-valuenow')
  await page.screenshot({ path: info.outputPath('story.png') })
  await expect(progress).toHaveAttribute('aria-valuenow', String(value))
  if (mobile) await surface.dispatchEvent('pointerup', touch)
  else await page.mouse.up()
  const video = page.locator('video')
  await expect(video).toBeVisible({ timeout: 8000 })
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(0)
  if (mobile) await video.dispatchEvent('pointerdown', touch)
  else {
    await video.hover()
    await page.mouse.down()
  }
  await expect.poll(() => video.evaluate((el: HTMLVideoElement) => el.paused)).toBe(true)
  if (mobile) await video.dispatchEvent('pointercancel', touch)
  else await page.mouse.up()
  await expect(page).toHaveURL('/')
})

test('[009-AC3][009-AC12][009-AC14] кольцо, лайк и зрители', async ({
  page,
  browser,
  baseURL,
}, info) => {
  const context = await browser.newContext({ baseURL, viewport: page.viewportSize() })
  const viewer = context.request
  try {
    const username = await registerForTest(page.request)
    const name = await registerForTest(viewer)
    const owner = await (await page.request.get('/api/auth/me')).json()
    expect((await viewer.put('/api/follows/' + owner.id)).ok()).toBe(true)
    const item = await story(page.request, (await photo(page)).buffer)
    const tab = await context.newPage()
    await tab.goto('/')
    const ring = tab.getByRole('link', { name: 'Новая история ' + username })
    await expect(ring).toBeVisible()
    await tab.screenshot({ path: info.outputPath('ring.png') })
    await ring.click()
    await tab.getByRole('button', { name: 'Пауза' }).click()
    await page.goto('/notifications')
    await expect(
      page.getByText('подписался(-ась) на ваши обновления.', { exact: false }).first(),
    ).toBeVisible()
    await tab.getByRole('button', { name: 'Нравится', exact: true }).click()
    await expect(page.getByText('вашей истории.', { exact: false })).toBeVisible()
    const notices = await page.request.get('/api/notifications')
    expect(notices.status()).toBe(200)
    expect((await notices.json()).items).toContainEqual(
      expect.objectContaining({ kind: 'STORY_LIKE', storyId: item.id }),
    )
    await tab.getByRole('button', { name: 'Убрать отметку «Нравится»' }).click()
    await expect(tab.getByRole('button', { name: 'Нравится', exact: true })).toBeEnabled()
    await expect(tab.getByRole('button', { name: 'Кто посмотрел' })).toHaveCount(0)
    expect((await viewer.get('/api/stories/' + item.id + '/viewers')).status()).toBe(404)
    await tab.getByRole('link', { name: 'Закрыть' }).click()
    await expect(tab.getByRole('link', { name: 'Просмотрено ' + username })).toBeVisible()
    await page.goto('/stories/' + username)
    await page.getByRole('button', { name: 'Кто посмотрел' }).click()
    await expect(page.getByRole('dialog').getByText(name)).toHaveCount(1)
    await page.screenshot({ path: info.outputPath('viewers.png') })
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Ещё' }).click()
    await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click()
    await expect(page).toHaveURL('/')
    expect(await (await viewer.get('/api/stories')).json()).toEqual([])
  } finally {
    await context.close()
  }
})

test('[009-AC5][009-AC6][009-AC7][009-AC11] открытая история истекает даже на паузе', async ({
  page,
  playwright,
  baseURL,
}, info) => {
  const other = await playwright.request.newContext({ baseURL })
  try {
    const username = await registerForTest(page.request)
    const name = await registerForTest(other)
    const file = await photo(page)
    for (const user of [username, name]) {
      const own = user === username
      const item = await story(own ? page.request : other, file.buffer)
      await prisma.story.update({
        where: { id: item.id },
        data: { createdAt: new Date(Date.now() - 86400000 + 4500) },
      })
      await page.goto('/stories/' + user)
      await page.getByRole('button', { name: 'Пауза' }).click()
      await expect(page).toHaveURL(own ? '/archive/stories' : '/', { timeout: 8000 })
      if (own) {
        const tile = page.getByRole('button', { name: 'Открыть историю' })
        await expect(tile).toBeVisible()
        await page.screenshot({ path: info.outputPath('archive.png') })
        await tile.click()
        await page.getByRole('dialog').getByRole('button', { name: 'Ещё' }).click()
        await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click()
        await expect(page.getByRole('alertdialog')).toHaveCount(0)
        await expect(tile).toHaveCount(0)
      }
      expect((await page.request.get('/api/media/' + item.mediaId)).status()).toBe(404)
      expect((await page.request.put('/api/stories/' + item.id + '/like')).status()).toBe(404)
    }
  } finally {
    await other.dispose()
  }
})

test('[009-AC1][009-AC3][009-AC5][009-AC8][009-AC9][009-AC10] фото отклонено, Reel играет и не истекает', async ({
  page,
}, info) => {
  await registerForTest(page.request)
  const image = await photo(page)
  await page.goto('/create/reel')
  const input = page.getByLabel('Выбрать файлы')
  await input.setInputFiles(image)
  await expect(page.getByRole('alert')).toContainText('Этот файл не поддерживается.')
  await uploadVideo(page, 'REEL')
  await page.getByLabel('Подпись').fill('Мой ролик')
  await page.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/reels\/.+/)
  const url = new URL(page.url()).pathname
  const reelId = url.split('/')[2]
  const video = page.getByLabel('Мой ролик')
  await video.evaluate((el: HTMLVideoElement) => el.play())
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.currentTime))
    .toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Нравится', exact: true }).click()
  await page.getByRole('button', { name: 'Убрать отметку «Нравится»' }).click()
  await page.getByRole('button', { name: 'Сохранить', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Убрать из сохранённого' })).toBeVisible()
  await prisma.reel.update({
    where: { id: reelId },
    data: { createdAt: new Date(Date.now() - 86401000) },
  })
  const source = await video.getAttribute('src')
  await page.goto('/reels')
  const card = page
    .getByRole('article')
    .filter({ has: page.locator('video[src="' + source + '"]') })
  await expect(card).toBeVisible()
  await expect(card.getByRole('status')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('movie.png') })
  await card.getByRole('button', { name: 'Ещё' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(card).toHaveCount(0)
  expect((await page.request.get('/api' + url)).status()).toBe(404)
})

test('[009-AC2][009-AC3] Reel уведомляет о лайке и исчезает при потере доступа', async ({
  page,
  playwright,
  baseURL,
}) => {
  const owner = await playwright.request.newContext({ baseURL })
  try {
    await registerForTest(owner)
    await registerForTest(page.request)
    const file = await owner.post('/api/media?purpose=REEL', {
      data: await readFile(new URL('./007-video.mp4', import.meta.url)),
      headers: { 'Content-Type': 'video/mp4' },
    })
    expect(file.status()).toBe(201)
    const mediaId = (await file.json()).mediaId
    const created = await owner.post('/api/reels', { data: { mediaId, caption: 'Ролик' } })
    expect(created.status()).toBe(201)
    const reelId = (await created.json()).id
    const previous = page
      .getByRole('article')
      .filter({ has: page.locator('video[src="/api/media/' + mediaId + '"]') })
    const profile = await (await owner.get('/api/me/profile')).json()
    const like = '/api/reels/' + reelId + '/like'
    expect((await page.request.put(like)).status()).toBe(204)
    const notices = await owner.get('/api/notifications')
    expect(notices.status()).toBe(200)
    expect((await notices.json()).items).toContainEqual(
      expect.objectContaining({ kind: 'REEL_LIKE', reelId }),
    )
    expect((await page.request.delete(like)).status()).toBe(204)
    for (const name of ['Нравится', 'Сохранить']) {
      await page.goto('/reels')
      await expect(previous).toBeVisible()
      const hidden = await owner.patch('/api/me/profile', {
        data: { ...profile, isPrivate: true },
      })
      expect(hidden.status()).toBe(204)
      await previous.getByRole('button', { name, exact: true }).click()
      await expect(previous).toHaveCount(0)
      const restored = await owner.patch('/api/me/profile', { data: profile })
      expect(restored.status()).toBe(204)
    }
    expect((await owner.delete('/api/reels/' + reelId)).status()).toBe(204)
  } finally {
    await owner.dispose()
  }
})
