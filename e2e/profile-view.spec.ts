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
