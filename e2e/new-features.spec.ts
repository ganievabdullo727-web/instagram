import { expect, test, type Page } from '@playwright/test'
import { randomUUID } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import type { CurrentUser, UploadedMedia } from '@instagram/shared'
import { prisma } from '../apps/backend/src/lib/prisma.js'
import { registerForTest } from './session.js'

const photo = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEElEQVQImWNIrj0DRwzEcQCxQhrBFGeZTQAAAABJRU5ErkJggg==',
  'base64',
)

async function upload(page: Page, purpose: string, bytes: Buffer, mimeType: string) {
  const response = await page.request.post('/api/media', {
    params: { purpose },
    headers: { 'Content-Type': mimeType },
    data: bytes,
  })
  expect(response.status()).toBe(201)
  return ((await response.json()) as UploadedMedia).mediaId
}

async function getMe(page: Page) {
  return (await (await page.request.get('/api/auth/me')).json()) as CurrentUser
}

// Ягон саҳифа набояд ба паҳлӯ ҳаракат кунад.
async function checkWidth(page: Page) {
  const extra = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  )
  expect(extra, page.url()).toBeLessThanOrEqual(0)
}

async function openSecond(page: Page, baseURL?: string) {
  const browser = page.context().browser()
  if (!browser) throw new Error('Браузер нест')
  const second = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  const username = await registerForTest(second.request)
  return { second, username }
}

test('комментарий, хештег, упоминание и жалоба на Reel', async ({ page, baseURL }) => {
  const viewerName = await registerForTest(page.request)
  const { second: author, username: authorName } = await openSecond(page, baseURL)
  const clip = await readFile(new URL('./007-video.mp4', import.meta.url))
  const mediaId = await upload(author, 'REEL', clip, 'video/mp4')
  const tag = 'тест' + authorName.slice(-6)
  const caption = 'Ролик #' + tag + ' @' + viewerName
  const reel = await author.request.post('/api/reels', { data: { mediaId, caption } })
  expect(reel.status()).toBe(201)
  const { id } = await reel.json()

  await page.goto('/reels/' + id)
  await page.getByRole('button', { name: 'Комментарии' }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: 'Добавьте комментарий' }).fill('Классный ролик')
  await dialog.getByRole('button', { name: 'Опубликовать' }).click()
  await expect(dialog.getByText('Классный ролик')).toBeVisible()
  await page.keyboard.press('Escape')

  await page.getByRole('link', { name: '#' + tag }).click()
  await expect(page.getByRole('heading', { name: '#' + tag })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Reel 1' })).toBeVisible()
  await checkWidth(page)

  await page.goto('/search')
  await page.getByRole('searchbox', { name: 'Поиск пользователей' }).fill('#' + tag)
  await expect(page.getByRole('link', { name: new RegExp('#' + tag) })).toBeVisible()

  await page.goto('/notifications')
  await expect(page.getByText('упомянул(-а) вас.').first()).toBeVisible()
  await author.close()
})

test('история для близких друзей: ответ уходит в чат', async ({ page, baseURL }) => {
  const viewerName = await registerForTest(page.request)
  const { second: author, username: authorName } = await openSecond(page, baseURL)
  const viewer = await getMe(page)
  const mediaId = await upload(author, 'STORY', photo, 'image/png')
  const story = await author.request.post('/api/stories', { data: { mediaId, closeOnly: true } })
  expect(story.status()).toBe(201)
  expect(await (await page.request.get('/api/stories/users/' + authorName)).json()).toEqual([])

  await author.goto('/profile/' + viewerName)
  await author.getByRole('button', { name: 'Другие действия' }).click()
  await author.getByRole('menuitem', { name: 'Добавить в близкие друзья' }).click()
  await expect(author.getByText('Добавлен(-а) в близкие друзья')).toBeVisible()
  const friends = await (await author.request.get('/api/me/close-friends')).json()
  expect(friends).toEqual([expect.objectContaining({ id: viewer.id })])

  await page.goto('/stories/' + authorName)
  await page.getByRole('textbox', { name: 'Ответить на историю' }).fill('Красиво')
  await page.getByRole('button', { name: 'Отправить', exact: true }).click()
  await expect(page.getByText('Отправлено')).toBeVisible()
  await author.goto('/direct')
  await author.getByRole('link', { name: /Demo/ }).click()
  await expect(author.getByText('Красиво').last()).toBeVisible()
  await author.close()
})

test('чат: ответ, удаление у себя, капсула и удаление чата', async ({ page, baseURL }) => {
  await registerForTest(page.request)
  const { second: partner } = await openSecond(page, baseURL)
  const { id: userId } = await getMe(partner)
  const chat = await page.request.post('/api/direct', { data: { userId } })
  expect(chat.status()).toBe(201)
  const path = '/direct/' + (await chat.json()).id
  await partner.request.post('/api' + path + '/messages', { data: { text: 'Привет' } })

  await page.goto(path)
  await page.getByRole('article').filter({ hasText: 'Привет' }).hover()
  await page.getByRole('button', { name: 'Действия с сообщением' }).click()
  await page.getByRole('menuitem', { name: 'Ответить' }).click()
  await page.getByRole('textbox', { name: 'Сообщение' }).fill('Мой ответ')
  await page.getByRole('button', { name: 'Отправить', exact: true }).click()
  const answer = page.getByRole('article').filter({ hasText: 'Мой ответ' })
  await expect(answer).toContainText('Привет')

  const openAt = new Date(Date.now() + 60 * 60 * 1000).toISOString()
  const capsule = await page.request.post('/api' + path + '/messages', {
    data: { text: 'Секрет', openAt },
  })
  expect(capsule.status()).toBe(201)
  await partner.goto(path)
  await expect(partner.getByText('Капсула времени').last()).toBeVisible()
  await expect(partner.getByText('Секрет')).toHaveCount(0)
  await checkWidth(partner)

  await answer.hover()
  await answer.getByRole('button', { name: 'Действия с сообщением' }).click()
  await page.getByRole('menuitem', { name: 'Удалить' }).click()
  await page.getByRole('button', { name: 'Удалить у меня' }).click()
  await expect(answer).toHaveCount(0)
  await partner.reload()
  await expect(partner.getByRole('article').filter({ hasText: 'Мой ответ' })).toBeVisible()

  await page.getByRole('button', { name: 'Меню чата' }).click()
  await page.getByRole('menuitem', { name: 'Удалить чат' }).click()
  await page.getByRole('button', { name: 'Удалить у всех' }).click()
  await expect(page).toHaveURL('/direct')
  expect((await partner.request.get('/api' + path)).status()).toBe(404)
  await partner.close()
})

test('группа, блокировка и жалоба, которую разбирает администратор', async ({ page, baseURL }) => {
  await registerForTest(page.request)
  const { second: other, username: otherName } = await openSecond(page, baseURL)
  const group = await page.request.post('/api/groups', {
    data: { title: 'Наша группа', userIds: [(await getMe(other)).id] },
  })
  expect(group.status()).toBe(201)
  await other.goto('/direct')
  await expect(other.getByRole('link', { name: /Наша группа/ })).toBeVisible()

  await page.goto('/profile/' + otherName)
  await page.getByRole('button', { name: 'Другие действия' }).click()
  await page.getByRole('menuitem', { name: 'Пожаловаться' }).click()
  await page.getByRole('radio', { name: 'Спам' }).click()
  await page.getByRole('button', { name: 'Отправить жалобу' }).click()
  await expect(page.getByText('Спасибо, жалоба отправлена.')).toBeVisible()

  await page.getByRole('button', { name: 'Другие действия' }).click()
  await page.getByRole('menuitem', { name: 'Заблокировать' }).click()
  await page.getByRole('button', { name: 'Заблокировать' }).click()
  await expect(page.getByText('Вы заблокировали этот аккаунт')).toBeVisible()
  await page.goto('/settings/blocked')
  await page.getByRole('button', { name: 'Разблокировать' }).click()
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Разблокировать', exact: true })
    .click()
  await expect(page.getByText('Вы никого не заблокировали.')).toBeVisible()

  // Одами оддӣ админкаро намебинад.
  await page.goto('/admin')
  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible()
  const me = await getMe(page)
  await prisma.user.update({ where: { id: me.id }, data: { role: 'ADMIN' } })
  await page.goto('/admin')
  const report = page.getByRole('listitem').filter({ hasText: otherName })
  await expect(report).toContainText('Спам')
  await checkWidth(page)
  await report.getByRole('button', { name: 'Нарушения нет' }).click()
  await expect(report).toHaveCount(0)

  await page.goto('/admin/users')
  await page.getByRole('searchbox', { name: 'Поиск' }).fill(otherName)
  const row = page.getByRole('listitem').filter({ hasText: otherName })
  await expect(page.getByRole('listitem')).toHaveCount(1)
  await row.getByRole('button', { name: 'Заблокировать' }).click()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Заблокировать' }).click()
  await expect(row.getByRole('button', { name: 'Разблокировать' })).toBeVisible()
  expect((await other.request.get('/api/auth/me')).status()).toBe(401)
  await checkWidth(page)
  await other.close()
})

test('прямой эфир: зритель видит видео, комментарий и конец', async ({
  browser,
  baseURL,
}, info) => {
  const viewport = info.project.use.viewport
  const { chromium } = await import('@playwright/test')
  // Камераи сохта, то тест дар ҳар компютер кор кунад.
  const args = ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream']
  const camera = await chromium.launch({ args, channel: process.env.PW_CHANNEL })
  const host = await camera.newPage({ baseURL, viewport })
  const viewer = await browser.newPage({ baseURL, viewport })
  const hostName = await registerForTest(host.request)
  await registerForTest(viewer.request)
  const { id } = await getMe(host)
  await viewer.request.put('/api/follows/' + id)

  await host.goto('/live')
  await host.getByLabel('О чём эфир').fill('Проверка')
  await host.getByRole('button', { name: 'Начать эфир' }).click()
  await expect(host.getByRole('button', { name: 'Завершить' })).toBeVisible()
  await viewer.goto('/')
  await viewer.getByRole('link', { name: 'Эфир ' + hostName }).click()
  const video = viewer.getByLabel('Видео эфира')
  await expect
    .poll(() => video.evaluate((el: HTMLVideoElement) => el.videoWidth), { timeout: 15_000 })
    .toBeGreaterThan(2)
  await expect(host.getByRole('status', { name: 'Зрителей: 1' })).toBeVisible()
  await viewer.getByRole('textbox', { name: 'Добавьте комментарий' }).fill('Вижу вас')
  await viewer.getByRole('button', { name: 'Отправить' }).click()
  await expect(host.getByText('Вижу вас')).toBeVisible()
  await checkWidth(viewer)
  await host.getByRole('button', { name: 'Завершить' }).click()
  await expect(viewer.getByRole('heading', { name: 'Эфир завершён.' })).toBeVisible()
  await viewer.close()
  await camera.close()
})

test('страницы входа и настроек открываются, аккаунт удаляется', async ({ page }) => {
  for (const path of ['/login', '/register']) {
    await page.goto(path)
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await checkWidth(page)
  }
  for (const path of ['/sw.js', '/manifest.webmanifest', '/icon-192.png'])
    expect((await page.request.get(path, { maxRedirects: 0 })).status(), path).toBe(200)

  const username = 'qa' + randomUUID().replaceAll('-', '').slice(0, 18)
  const password = randomUUID()
  const data = { username, email: username + '@example.test', fullName: 'Demo', password }
  expect((await page.request.post('/api/auth/register', { data })).status()).toBe(201)
  for (const path of ['', '/blocked', '/close-friends', '/notifications', '/delete']) {
    await page.goto('/settings' + path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await checkWidth(page)
  }
  await page.getByLabel('Ваш пароль').fill('не тот пароль')
  await page.getByRole('button', { name: 'Удалить аккаунт навсегда' }).click()
  await expect(page.getByRole('alert').first()).toBeVisible()
  await page.getByLabel('Ваш пароль').fill(password)
  await page.getByRole('button', { name: 'Удалить аккаунт навсегда' }).click()
  await expect(page).toHaveURL('/login')
  expect(await prisma.user.count({ where: { username } })).toBe(0)
})
