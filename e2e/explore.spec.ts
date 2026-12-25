import { expect, test } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { prisma } from '../apps/backend/src/lib/prisma.js'
import { mediaFolder } from '../apps/backend/src/modules/media/media.service.js'
import { registerForTest } from './session.js'

test('[008-AC1][008-AC3][008-AC5][008-AC6][008-AC7][008-AC8][008-AC9] Explore и личные закладки', async ({
  page,
  playwright,
  baseURL,
}, info) => {
  const owner = await playwright.request.newContext({ baseURL })
  try {
    expect((await owner.get('/api/me/saved')).status()).toBe(401)
    await registerForTest(owner)
    await registerForTest(page.request)
    const me = await (await owner.get('/api/auth/me')).json()
    await page.evaluate(() => {
      document.body.style.background = 'linear-gradient(45deg, #143852, #4fa495, #ffeac8)'
    })
    const file = await owner.post('/api/media?purpose=POST', {
      data: await page.screenshot(),
      headers: { 'Content-Type': 'image/png' },
    })
    expect(file.status()).toBe(201)
    const mediaId = (await file.json()).mediaId
    const post = await owner.post('/api/posts', {
      data: { mediaIds: [mediaId], caption: 'Кадр' },
    })
    expect(post.status()).toBe(201)
    const postId = (await post.json()).id
    const path = '/api/posts/' + postId
    expect((await owner.patch(path, { data: { hideLikes: true } })).status()).toBe(204)
    expect((await page.request.put(path + '/like')).status()).toBe(204)

    // До загрузки видео в 013 используем сохранённый MP4.
    const clip = await readFile(new URL('./007-video.mp4', import.meta.url))
    const fileName = randomUUID()
    await writeFile(mediaFolder + fileName, clip, { flag: 'wx' })
    const video = await prisma.media.create({
      data: {
        ownerId: me.id,
        fileName,
        purpose: 'REEL',
        kind: 'VIDEO',
        mimeType: 'video/mp4',
        size: clip.length,
      },
    })
    const reel = await prisma.reel.create({
      data: {
        authorId: me.id,
        mediaId: video.id,
        caption: 'Ролик',
        createdAt: new Date('2120-01-01'),
      },
    })
    await page.goto('/explore')
    const main = page.getByRole('main')
    const photo = main
      .getByRole('link', { name: 'Публикация' })
      .filter({ has: page.locator('img[src="/api/media/' + mediaId + '"]') })
    const movie = main
      .getByRole('link', { name: 'Reel' })
      .filter({ has: page.locator('video[src="/api/media/' + video.id + '"]') })
    const save = page.getByRole('button', { name: 'Сохранить', exact: true })
    const remove = page.getByRole('button', { name: 'Убрать из сохранённого' })
    await expect(photo).toHaveAttribute('href', '/p/' + postId)
    await expect(movie).toHaveAttribute('href', '/reels/' + reel.id)
    await expect(movie.locator('video')).not.toHaveAttribute('controls')
    await expect(photo.getByRole('status')).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('explore.png') })
    await photo.click()
    await expect(page.getByRole('article')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Отметки «Нравится»' })).toHaveCount(0)
    await page.route(
      '**/api/me/saved/posts/' + postId,
      (route) => route.fulfill({ status: 500, json: { code: 'SERVER_ERROR' } }),
      { times: 1 },
    )
    await save.click()
    await expect(page.getByRole('article').getByRole('alert')).toBeVisible()
    await expect(save).toBeEnabled()
    await save.click()
    await expect(remove).toBeVisible()
    await page.goBack()
    await movie.click()
    const player = page.getByLabel('Ролик', { exact: true })
    await expect.poll(() => player.evaluate((el: HTMLVideoElement) => el.videoWidth)).toBe(320)
    await page.screenshot({ path: info.outputPath('reel.png') })
    await save.click()
    await expect(remove).toBeVisible()
    await page.reload()
    await expect(remove).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL('/explore')
    await page.goto('/saved')
    await expect(photo).toBeVisible()
    await expect(movie).toBeVisible()
    await page.screenshot({ path: info.outputPath('saved.png') })
    expect((await (await owner.get('/api/me/saved')).json()).items).toHaveLength(0)
    await movie.click()
    await remove.click()
    await expect(save).toBeVisible()
    await page.goBack()
    await expect(page).toHaveURL('/saved')
    await expect(movie).toHaveCount(0)
    await expect(photo).toBeVisible()
    expect((await owner.put(path + '/archive')).status()).toBe(204)
    await page.reload()
    await expect(photo).toHaveCount(0)
    await expect(main.getByText('Сохранить', { exact: true })).toBeVisible()
    await page.screenshot({ path: info.outputPath('empty.png') })
    await prisma.reel.delete({ where: { id: reel.id } })
    expect((await page.request.get('/api/reels/' + reel.id)).status()).toBe(404)
  } finally {
    await owner.dispose()
  }
})

test('[008-AC7][008-AC9] пустой список без чужих превью', async ({ page }) => {
  await registerForTest(page.request)
  await page.goto('/saved')
  const main = page.getByRole('main')
  await expect(main.getByText('Сохранить', { exact: true })).toBeVisible()
  await expect(main.getByRole('link', { name: 'Публикация' })).toHaveCount(0)
})
