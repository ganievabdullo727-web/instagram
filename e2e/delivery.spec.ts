import { expect, test as base, type Page } from '@playwright/test'
import type { Profile, UploadedMedia } from '@instagram/shared'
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
      const authorName = await registerForTest(author.request)
      const viewerName = await registerForTest(page.request)
      expect(authorName).not.toBe(viewerName)

      const authorSession = await author.request.get('/api/auth/me')
      expect(authorSession.status()).toBe(200)
      expect(await authorSession.json()).toMatchObject({ username: authorName })

      const viewerSession = await page.request.get('/api/auth/me')
      expect(viewerSession.status()).toBe(200)
      expect(await viewerSession.json()).toMatchObject({ username: viewerName })
      await use({ author, authorName, viewerName })
    } finally {
      await author.close()
    }
  },
})

test.describe('T4 · Первые шаги локальной демонстрации', () => {
  test.skip(
    process.env.DELIVERY_T4 !== '1',
    'Локальный интеграционный прогон 005 запускается отдельно',
  )

  test('[005-AC2] публикация: сохранение профиля и загрузка фото для карусели', async ({
    participants: { author, authorName },
  }) => {
    const fullName = 'Автор демонстрации'
    const profile = await author.request.patch('/api/me/profile', {
      data: {
        username: authorName,
        fullName,
        bio: 'Проверка локальной публикации',
        website: '',
        gender: null,
        isPrivate: false,
        avatarId: null,
      },
    })
    expect(profile.status()).toBe(204)
    await author.goto('/profile/' + authorName)
    await expect(author.getByText(fullName, { exact: true })).toBeVisible()

    const upload = await author.request.post('/api/media', {
      params: { purpose: 'POST' },
      headers: { 'Content-Type': 'image/png' },
      data: photo,
    })
    expect(upload.status(), '013: первое фото для карусели должно загрузиться').toBe(201)
    expect(await upload.json()).toMatchObject({
      mediaId: expect.any(String),
      kind: 'IMAGE',
    })
  })

  test('[005-AC2] знакомство и Direct: заявка ожидает, первое сообщение запрещено', async ({
    page,
    participants: { author, authorName, viewerName },
  }) => {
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
  })

  test('[005-AC2] Stories и Reels: загрузка фото для новой Story', async ({
    participants: { author },
  }) => {
    const upload = await author.request.post('/api/media', {
      params: { purpose: 'STORY' },
      headers: { 'Content-Type': 'image/png' },
      data: photo,
    })
    expect(upload.status(), '013: фото для Story должно загрузиться').toBe(201)
    const media = (await upload.json()) as UploadedMedia
    expect(media).toMatchObject({ mediaId: expect.any(String), kind: 'IMAGE' })

    const story = await author.request.post('/api/stories', { data: { mediaId: media.mediaId } })
    expect(story.status(), '009: автор может опубликовать Story из загруженного файла').toBe(201)
  })
})
