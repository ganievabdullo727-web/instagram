import { expect, test as base, type Page } from '@playwright/test'
import type { Profile, UploadedMedia } from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { prisma } from '../apps/backend/src/lib/prisma.js'
import { registerForTest } from './session.js'

const photo = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEElEQVQImWNIrj0DRwzEcQCxQhrBFGeZTQAAAABJRU5ErkJggg==',
  'base64',
)

const test = base.extend<{
  participants: { author: Page; authorName: string; viewerName: string }
}>({
  participants: async ({ browser, page, baseURL, isMobile, hasTouch }, use) => {
    const author = await browser.newPage({
      baseURL,
      viewport: page.viewportSize(),
      isMobile,
      hasTouch,
    })
    try {
      const authorName = await registerAuthor(author)
      const viewerName = await registerForTest(page.request)
      expect(authorName).not.toBe(viewerName)

      const authorSession = await author.request.get('/api/auth/me')
      expect(authorSession.status()).toBe(200)
      expect(await authorSession.json()).toMatchObject({ username: authorName })

      const viewerSession = await page.request.get('/api/auth/me')
      expect(viewerSession.status()).toBe(200)
      expect(await viewerSession.json()).toMatchObject({ username: viewerName })
      await use({ author, authorName, viewerName })
      for (const participant of [author, page]) {
        const overflow = await participant.evaluate(() => {
          const root = document.documentElement
          return root.scrollWidth - root.clientWidth
        })
        expect(overflow, '[014-AC4] ширина страницы в конце сценария').toBeLessThanOrEqual(0)
      }
    } finally {
      await author.close()
    }
  },
})

async function registerAuthor(page: Page) {
  const username = 'qa' + randomUUID().replaceAll('-', '').slice(0, 18)
  await page.goto('/register')
  await page.getByLabel('Электронный адрес', { exact: true }).fill(username + '@example.test')
  await page.getByLabel('Имя и фамилия').fill('Demo')
  await page.getByLabel('Имя пользователя', { exact: true }).fill(username)
  await page.getByLabel('Пароль', { exact: true }).fill(randomUUID())
  await page.getByRole('button', { name: 'Создать', exact: true }).click()
  await expect(page).toHaveURL('/')
  return username
}

async function upload(page: Page, purpose: 'STORY' | 'REEL', bytes: Buffer, mimeType: string) {
  const response = await page.request.post('/api/media', {
    params: { purpose },
    headers: { 'Content-Type': mimeType },
    data: bytes,
  })
  expect(response.status()).toBe(201)
  return ((await response.json()) as UploadedMedia).mediaId
}

test.describe('T4 · Три локальных сценария', () => {
  test.skip(
    process.env.DELIVERY_T4 !== '1',
    'Локальный интеграционный прогон 005 запускается отдельно',
  )

  test('[005-AC2] публикация и отклики', async ({
    page,
    hasTouch,
    participants: { author, authorName, viewerName },
  }, info) => {
    const fullName = 'Автор демонстрации'
    await author.goto('/settings/profile')
    const name = author.getByRole('textbox', { name: 'Имя и фамилия' })
    await expect(async () => {
      await name.click()
      await name.evaluate((input) => (input as HTMLInputElement).select())
      await author.keyboard.insertText(fullName)
      await expect(name).toHaveValue(fullName, { timeout: 1000 })
    }).toPass({ timeout: 8000 })
    await author.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await expect(author).toHaveURL('/profile/' + authorName)
    await expect(author.getByText(fullName, { exact: true })).toBeVisible()

    await author.goto('/create')
    const dialog = author.getByRole('dialog')
    const caption = 'Карусель ' + authorName
    const captionScreenshot = await dialog.getByRole('heading', { level: 1 }).screenshot()
    const wholeScreenshot = await author.screenshot()
    const uploads: string[] = []
    author.on('response', async (response) => {
      if (response.url().includes('/api/media?purpose=POST') && response.status() === 201) {
        uploads.push((await response.json()).mediaId)
      }
    })
    await dialog.locator('input[type=file]').setInputFiles([
      { name: 'page.png', mimeType: 'image/png', buffer: wholeScreenshot },
      { name: 'title.png', mimeType: 'image/png', buffer: captionScreenshot },
    ])
    await dialog.getByRole('button', { name: 'Далее' }).click()
    await dialog.getByRole('textbox', { name: 'Описание' }).fill(caption)
    await dialog.getByRole('button', { name: 'Поделиться' }).click()
    await expect(author).toHaveURL(/\/p\/[^/]+$/)
    const postPath = new URL(author.url()).pathname
    await expect.poll(() => uploads.length).toBe(2)
    const files = author.getByRole('group', { name: 'Файлы публикации' }).getByRole('img')
    await expect(files.nth(0)).toHaveAttribute('src', '/api/media/' + uploads[0])
    await expect(files.nth(1)).toHaveAttribute('src', '/api/media/' + uploads[1])

    const comment = 'Комментарий от ' + viewerName
    const openFromFeed = async () => {
      await page.goto('/')
      const card = page.getByRole('article').filter({ hasText: caption })
      await expect(card).toBeVisible()
      if (process.env.TEAM_PREVIEW_DEMO === '1')
        await expect(card.getByRole('button', { name: 'Репост', exact: true })).toBeEnabled()
      const link = card.getByRole('link', { name: 'Комментарии' })
      await expect(link).toHaveAttribute('href', postPath + '#comments')
      await link.scrollIntoViewIfNeeded()
      await expect(async () => {
        if (new URL(page.url()).pathname === '/') {
          if (hasTouch) await link.tap()
          else await link.click()
        }
        await expect(page).toHaveURL(postPath + '#comments', { timeout: 1500 })
      }).toPass({ timeout: 8000 })
    }
    await openFromFeed()
    await page.getByRole('button', { name: 'Нравится', exact: true }).click()
    const comments = page.getByRole('region', { name: 'Комментарии' })
    await comments.getByRole('textbox', { name: 'Добавьте комментарий' }).fill(comment)
    await comments.getByRole('button', { name: 'Опубликовать', exact: true }).click()
    await expect(comments.getByText(comment)).toBeVisible()

    await author.reload()
    await expect(
      author.getByRole('region', { name: 'Комментарии' }).getByText(comment),
    ).toBeVisible()
    const postResponse = await author.request.get('/api/posts/' + postPath.split('/').at(-1))
    expect(postResponse.status()).toBe(200)
    expect((await postResponse.json()).likeCount).toBe(1)
    await openFromFeed()
    await expect(page.getByRole('article').getByText(caption, { exact: true })).toBeVisible()
    await expect(
      page.getByRole('group', { name: 'Файлы публикации' }).getByRole('img'),
    ).toHaveCount(2)
    await expect(page.getByRole('button', { name: 'Больше не нравится' })).toBeVisible()
    await expect(comments.getByText(comment)).toBeVisible()
    await info.attach('публикация', {
      body: JSON.stringify({ postPath, uploads }),
      contentType: 'application/json',
    })
    await author.screenshot({ path: info.outputPath('post-author.png') })
    await page.screenshot({ path: info.outputPath('post-viewer.png') })
  })

  test('[005-AC2] знакомство и Direct: заявка, доставка сообщения и запрет после отписки', async ({
    page,
    participants: { author, authorName, viewerName },
  }, info) => {
    const saved = await author.request.patch('/api/me/profile', {
      data: {
        username: authorName,
        fullName: 'Закрытый профиль',
        bio: '',
        website: 'https://example.test',
        gender: null,
        isPrivate: true,
        avatarId: null,
      },
    })
    expect(saved.status()).toBe(204)

    await page.goto('/search')
    await page.getByRole('searchbox', { name: 'Поиск пользователей' }).fill(authorName)
    await page.getByRole('link', { name: new RegExp(authorName) }).click()
    await expect(page).toHaveURL('/profile/' + authorName)
    await page.getByRole('button', { name: 'Подписаться', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Запрос отправлен' })).toBeVisible()
    await expect(page.getByText('Это закрытый профиль')).toBeVisible()

    await author.goto('/follow-requests')
    await expect(author.getByRole('link', { name: new RegExp(viewerName) })).toBeVisible()
    const publicProfile = await page.request.get('/api/profiles/' + authorName)
    expect(publicProfile.status()).toBe(200)
    const profile = (await publicProfile.json()) as Profile
    expect(profile).toMatchObject({ followState: 'PENDING', canSeeContent: false, website: null })

    const direct = await page.request.post('/api/direct', { data: { userId: profile.id } })
    expect(direct.status(), '011: до одобрения нельзя открыть диалог для отправки').toBe(403)
    await author.getByRole('button', { name: 'Подтвердить' }).click()
    await expect(author.getByText('Нет запросов на подписку.')).toBeVisible()
    const opened = await page.request.post('/api/direct', { data: { userId: profile.id } })
    expect(opened.status()).toBe(201)
    const { id } = await opened.json()
    const chat = '/direct/' + id
    await Promise.all([author.goto(chat), page.goto(chat)])
    await expect(author.getByRole('heading', { name: 'Чат ' + viewerName })).toBeVisible()
    const sent = 'Первое сообщение от ' + viewerName
    await page.getByRole('textbox', { name: 'Сообщение' }).fill(sent)
    await page.getByRole('button', { name: 'Отправить', exact: true }).click()
    await expect(author.getByRole('article').getByText(sent, { exact: true })).toBeVisible()

    expect((await page.request.delete('/api/follows/' + profile.id)).status()).toBe(204)
    const blocked = 'Отправка после отписки'
    for (const peer of [author, page]) {
      const response = await peer.request.post('/api' + chat + '/messages', {
        data: { text: blocked },
      })
      expect(response.status()).toBe(403)
      await peer.reload()
      await expect(peer.getByRole('article').getByText(sent, { exact: true })).toBeVisible()
      await expect(peer.getByRole('article').getByText(blocked, { exact: true })).toHaveCount(0)
      await expect(peer.getByRole('textbox', { name: 'Сообщение' })).toHaveCount(0)
    }
    await info.attach('диалог', { body: JSON.stringify({ id }), contentType: 'application/json' })
    await author.screenshot({ path: info.outputPath('direct-author.png') })
    await page.screenshot({ path: info.outputPath('direct-viewer.png') })
  })

  test('[005-AC2] Stories и Reels: воспроизведение, лайки и архив', async ({
    page,
    participants: { author, authorName },
  }, info) => {
    const publishStory = async () => {
      const mediaId = await upload(author, 'STORY', photo, 'image/png')
      const response = await author.request.post('/api/stories', { data: { mediaId } })
      expect(response.status()).toBe(201)
      return { id: (await response.json()).id as string, mediaId }
    }
    const expired = await publishStory()
    const clip = await readFile(new URL('./007-video.mp4', import.meta.url))
    const reelMediaId = await upload(author, 'REEL', clip, 'video/mp4')
    const reel = await author.request.post('/api/reels', {
      data: { mediaId: reelMediaId, caption: 'Ролик ' + authorName },
    })
    expect(reel.status()).toBe(201)
    const { id: reelId } = await reel.json()
    const mediaPath = '/api/media/' + expired.mediaId
    const storiesPath = '/stories/' + authorName
    await page.goto(storiesPath)
    await expect(page.getByRole('img', { name: 'История' })).toBeVisible()

    const [{ now }] = await prisma.$queryRaw<{ now: Date }[]>`SELECT CURRENT_TIMESTAMP AS now`
    const createdAt = new Date(now.getTime() - 25 * 60 * 60 * 1000)
    await prisma.story.update({ where: { id: expired.id }, data: { createdAt } })
    await page.reload()
    await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible()
    expect((await page.request.get(mediaPath)).status()).toBe(404)

    const fresh = await publishStory()
    const activeResponse = await page.request.get('/api/stories/users/' + authorName)
    expect(activeResponse.status()).toBe(200)
    const active = await activeResponse.json()
    expect(active.map((item: { id: string }) => item.id)).toEqual([fresh.id])

    await page.goto(storiesPath)
    await page.getByRole('button', { name: 'Пауза' }).click()
    await expect(page.getByRole('img', { name: 'История' })).toBeVisible()
    await page.getByRole('button', { name: 'Нравится', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Убрать отметку «Нравится»' })).toBeVisible()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Убрать отметку «Нравится»' })).toBeVisible()
    await page.goto('/reels/' + reelId)
    const video = page.locator('video').first()
    await expect
      .poll(() => video.evaluate((element) => (element as HTMLVideoElement).currentTime))
      .toBeGreaterThan(0)
    const reelCard = page.getByRole('article')
    const liked = reelCard.getByRole('button', { name: 'Убрать отметку «Нравится»' })
    await reelCard.getByRole('button', { name: 'Нравится', exact: true }).click()
    await expect(liked).toBeVisible()
    await page.reload()
    await expect(liked).toBeVisible()
    await page.screenshot({ path: info.outputPath('reel-viewer.png') })

    const archive = await author.request.get('/api/me/archive/stories')
    expect(archive.status()).toBe(200)
    expect((await archive.json()).items).toEqual([expect.objectContaining({ id: expired.id })])
    await author.goto('/archive/stories')
    await author.getByRole('button', { name: 'Открыть историю' }).click()
    await expect(author.getByRole('dialog')).toBeVisible()
    await author.screenshot({ path: info.outputPath('archive-author.png') })
    await info.attach('срок и материалы', {
      body: JSON.stringify({ now, createdAt, expired, fresh, reelId }),
      contentType: 'application/json',
    })
  })
})

test.describe('Предел загрузки', () => {
  test.skip(process.env.DELIVERY_T2 !== '1', 'Требуются отдельная база и 500 МБ для медиа')
  test('[005-AC5] T2: карусель из десяти видео по 50 МБ и приватность файлов', async ({
    page,
    participants: { author },
  }) => {
    test.setTimeout(300_000)
    const profile = await author.request.get('/api/me/profile')
    expect(profile.status()).toBe(200)
    const saved = await author.request.patch('/api/me/profile', {
      data: { ...(await profile.json()), isPrivate: true },
    })
    expect(saved.status()).toBe(204)

    // Допустимый блок free дополняет короткое видео ровно до предела R-041.
    const clip = await readFile(new URL('./007-video.mp4', import.meta.url))
    const video = Buffer.alloc(50_000_000)
    clip.copy(video)
    video.writeUInt32BE(video.length - clip.length, clip.length)
    video.write('free', clip.length + 4)
    const mediaIds: string[] = []
    for (let index = 0; index < 10; index++) {
      video.writeUInt32BE(index, video.length - 4)
      const response = await author.request.post('/api/media?purpose=POST', {
        headers: { 'Content-Type': 'video/mp4' },
        data: video,
        timeout: 60_000,
      })
      expect(response.status()).toBe(201)
      mediaIds.push((await response.json()).mediaId)
      await response.dispose()
    }
    expect(new Set(mediaIds).size).toBe(10)
    const post = await author.request.post('/api/posts', { data: { mediaIds } })
    expect(post.status()).toBe(201)
    const { id } = await post.json()
    try {
      for (const mediaId of mediaIds) {
        const path = '/api/media/' + mediaId
        const headers = { Range: 'bytes=0-99' }
        const part = await author.request.get(path, { headers })
        expect(part.status()).toBe(206)
        expect(part.headers()['content-range']).toBe('bytes 0-99/50000000')
        expect((await page.request.get(path, { headers })).status()).toBe(404)
      }
      await author.goto('/p/' + id)
      const player = author.getByRole('article').locator('video').first()
      await player.evaluate(async (element: HTMLVideoElement) => {
        element.muted = true
        await element.play()
      })
      await expect
        .poll(() => player.evaluate((element: HTMLVideoElement) => element.currentTime))
        .toBeGreaterThan(0)
    } finally {
      await author.request.delete('/api/posts/' + id)
    }
  })
})
