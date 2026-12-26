import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test('[002-AC6] [002-AC8] переходы владельца по спискам и вкладкам', async ({ page }) => {
  const username = await registerForTest(page.request)
  await page.goto('/profile/' + username)
  await expect(page.getByRole('link', { name: 'Редактировать профиль' })).toHaveAttribute(
    'href',
    '/settings/profile',
  )
  for (const [label, title] of [
    ['подписчики', 'Подписчики'],
    ['подписки', 'Подписки'],
  ]) {
    await page.getByRole('link', { name: '0 ' + label }).click()
    const dialog = page.getByRole('dialog', { name: title + ' ' + username })
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(page).toHaveURL('/profile/' + username)
  }
  await expect(page.getByText('Пока нет публикаций.')).toBeVisible()
  await page.getByRole('tab', { name: 'Reels' }).click()
  await expect(page.getByText('Пока нет Reels.')).toBeVisible()
  await page.reload()
  await expect(page.getByRole('tab', { name: 'Reels', selected: true })).toBeVisible()
  await page.getByRole('tab', { name: 'Публикации' }).click()
  await expect(page.getByText('Пока нет публикаций.')).toBeVisible()
})

test('[002-AC9] [002-AC7] ссылка открывает публичный профиль без прав владельца', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const username = await registerForTest(page.request)
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/profile/' + username + '?tab=reels')
  await page.getByRole('button', { name: 'Скопировать ссылку на профиль' }).click()
  await expect(page.getByText('Ссылка скопирована')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toBe(new URL('/profile/' + username, page.url()).href)
  const viewer = await browser.newPage({ baseURL })
  try {
    await registerForTest(viewer.request)
    await viewer.goto(link)
    await expect(viewer.getByRole('heading', { name: username })).toBeVisible()
    await expect(viewer.getByRole('link', { name: 'Редактировать профиль' })).toHaveCount(0)
    await expect(viewer.getByRole('link', { name: 'Посмотреть архив' })).toHaveCount(0)
    await expect(viewer.getByRole('link', { name: '0 подписчики' })).toBeVisible()
  } finally {
    await viewer.close()
  }
})

test('[002-AC9] копирование ссылки сохраняет ограничения закрытого профиля', async ({
  page,
  context,
  browser,
  baseURL,
}) => {
  const username = await registerForTest(page.request)
  const website = 'https://example.test/private'
  const settings = await page.request.patch('/api/me/profile', {
    data: {
      username,
      fullName: 'Закрытый профиль',
      bio: '',
      website,
      gender: null,
      isPrivate: true,
      avatarId: null,
    },
  })
  expect(settings.status()).toBe(204)

  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/profile/' + username + '?tab=reels')
  await page.getByRole('button', { name: 'Скопировать ссылку на профиль' }).click()
  await expect(page.getByText('Ссылка скопирована')).toBeVisible()
  const link = await page.evaluate(() => navigator.clipboard.readText())
  expect(link).toBe(new URL('/profile/' + username, page.url()).href)

  const viewer = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  try {
    await registerForTest(viewer.request)
    await viewer.goto(link)
    await expect(viewer.getByRole('heading', { name: username, exact: true })).toBeVisible()
    await expect(viewer.getByText('Это закрытый профиль')).toBeVisible()
    await expect(viewer.getByRole('link', { name: website })).toHaveCount(0)
    await expect(viewer.getByRole('tab', { name: 'Публикации' })).toHaveCount(0)
    await expect(viewer.getByRole('link', { name: '0 подписчики' })).toHaveCount(0)
  } finally {
    await viewer.close()
  }
})

test('[002-AC4] [002-AC5] [002-AC6] [002-AC7] закрытый профиль меняется после одобрения и отписки', async ({
  page,
  browser,
  baseURL,
  isMobile,
  hasTouch,
}) => {
  const owner = await browser.newPage({
    baseURL,
    viewport: page.viewportSize(),
    isMobile,
    hasTouch,
  })
  try {
    const username = await registerForTest(owner.request)
    const viewer = await registerForTest(page.request)
    const profile = '/profile/' + username
    const api = '/api/profiles/' + username
    const website = 'https://example.test'
    const restrictedPaths = ['/posts', '/reels', '/followers', '/following']
    const saved = await owner.request.patch('/api/me/profile', {
      data: {
        username,
        fullName: 'Владелец профиля',
        bio: 'Описание закрытого профиля',
        website,
        gender: null,
        isPrivate: true,
        avatarId: null,
      },
    })
    expect(saved.status()).toBe(204)

    await owner.goto(profile)
    await expect(owner.getByRole('tab', { name: 'Публикации' })).toBeVisible()
    await expect(owner.getByRole('link', { name: '0 подписчики' })).toBeVisible()
    await expect(owner.getByRole('link', { name: '0 подписки' })).toBeVisible()

    await page.goto(profile + '/followers')
    await expect(page.getByText('Это закрытый профиль')).toBeVisible()
    await expect(page.getByText('Описание закрытого профиля')).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('link', { name: website })).toHaveCount(0)
    const backToProfile = page.getByRole('link', { name: 'Вернуться к профилю' })
    await expect(backToProfile).toBeVisible()
    await backToProfile.click()
    await expect(page).toHaveURL(profile)

    await page.getByRole('button', { name: 'Подписаться', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Запрос отправлен' })).toBeVisible()
    for (const path of restrictedPaths) {
      expect((await page.request.get(api + path)).status()).toBe(403)
    }

    await owner.goto('/follow-requests')
    await expect(owner.getByRole('link', { name: new RegExp(viewer) })).toBeVisible()
    await owner.getByRole('button', { name: 'Подтвердить' }).click()
    await expect(owner.getByText('Нет запросов на подписку.')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('link', { name: website })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Посмотреть архив' })).toHaveCount(0)
    await expect(page.getByRole('tab', { name: 'Публикации' })).toBeVisible()
    expect((await page.request.get(api + '/posts')).status()).toBe(200)
    await page.getByRole('tab', { name: 'Reels' }).click()
    await expect(page.getByRole('tab', { name: 'Reels', selected: true })).toBeVisible()
    await page.getByRole('link', { name: '1 подписчики' }).click()
    await expect(
      page.getByRole('dialog').getByRole('link', { name: new RegExp(viewer) }),
    ).toBeVisible()
    await page.getByRole('button', { name: 'Закрыть' }).click()
    await expect(page).toHaveURL(profile + '?tab=reels')
    await page.getByRole('link', { name: '0 подписки' }).click()
    await expect(page.getByRole('dialog').getByText('Пока нет подписок.')).toBeVisible()
    await page.getByRole('button', { name: 'Закрыть' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    await page.getByRole('button', { name: 'Подписки', exact: true }).click()
    await page.getByRole('button', { name: 'Отписаться' }).click()
    await expect(page.getByText('Это закрытый профиль')).toBeVisible()
    await expect(page.getByRole('tab', { name: 'Reels' })).toHaveCount(0)
    await expect(page.getByRole('link', { name: website })).toHaveCount(0)
    for (const path of restrictedPaths) {
      expect((await page.request.get(api + path)).status()).toBe(403)
    }
  } finally {
    await owner.close()
  }
})

test('[002-AC8] [014-AC7] владелец открывает личные разделы из профиля', async ({
  page,
  isMobile,
}) => {
  const username = await registerForTest(page.request)
  for (const [label, path, title] of [
    [isMobile ? 'Настройки' : 'Настройки профиля', '/settings', 'Настройки'],
    ['Посмотреть архив', '/archive', 'Архив публикаций'],
    ['Сохранённое', '/saved', 'Сохранённое'],
  ]) {
    await page.goto('/profile/' + username)
    await page.getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
  }
})
