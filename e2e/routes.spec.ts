import { registerForTest } from './session.js'
import {
  expect,
  request as playwright,
  test,
  type APIRequestContext,
  type Page,
} from '@playwright/test'
import { readFile } from 'node:fs/promises'

// Страницы с id в адресе открываются только для настоящей записи, поэтому тест сначала создаёт её.
async function upload(page: Page, purpose: 'POST' | 'STORY' | 'REEL') {
  const video = purpose === 'REEL'
  const file = await page.request.post('/api/media?purpose=' + purpose, {
    data: video
      ? await readFile(new URL('./007-video.mp4', import.meta.url))
      : await page.screenshot(),
    headers: { 'Content-Type': video ? 'video/mp4' : 'image/png' },
  })
  expect(file.status()).toBe(201)
  return (await file.json()).mediaId as string
}

async function create(request: APIRequestContext, url: string, data: object) {
  const result = await request.post(url, { data })
  expect(result.status()).toBe(201)
  return (await result.json()).id as string
}

async function openRecord(page: Page, baseURL: string, path: string, username: string) {
  if (path === '/p/demo') {
    const mediaIds = [await upload(page, 'POST')]
    return ['/p/' + (await create(page.request, '/api/posts', { mediaIds, caption: '' })), '']
  }
  if (path === '/stories/demo') {
    await create(page.request, '/api/stories', { mediaId: await upload(page, 'STORY') })
    return ['/stories/' + username, username]
  }
  if (path === '/reels/demo') {
    const mediaId = await upload(page, 'REEL')
    return ['/reels/' + (await create(page.request, '/api/reels', { mediaId, caption: '' })), '']
  }
  const friend = await playwright.newContext({ baseURL })
  try {
    const name = await registerForTest(friend)
    const userId = (await (await friend.get('/api/auth/me')).json()).id as string
    return ['/direct/' + (await create(page.request, '/api/direct', { userId })), name]
  } finally {
    await friend.dispose()
  }
}

const routes = [
  ['/', 'Instagram'],
  ['/login', 'Войти в Instagram'],
  ['/register', 'Создайте аккаунт Instagram'],
  ['/settings/password', 'Смена пароля'],
  ['/profile/demo', 'demo'],
  ['/profile/demo/followers', 'Подписчики demo'],
  ['/profile/demo/following', 'Подписки demo'],
  ['/settings/profile', 'Редактирование профиля'],
  ['/follow-requests', 'Запросы на подписку'],
  ['/search', 'Поиск'],
  ['/settings', 'Настройки'],
  ['/create', 'Создать публикацию'],
  ['/p/demo', 'Публикация'],
  ['/archive', 'Архив публикаций'],
  ['/explore', 'Интересное'],
  ['/saved', 'Сохранённое'],
  ['/create/story', 'Создать историю'],
  ['/create/reel', 'Создать Reel'],
  ['/stories/demo', 'Истории demo'],
  ['/archive/stories', 'Архив историй'],
  ['/reels', 'Reels'],
  ['/reels/demo', 'Reel'],
  ['/direct', 'Сообщения'],
  ['/direct/demo', 'Чат demo'],
  ['/notifications', 'Уведомления'],
  ['/settings/preferences', 'Язык и тема'],
]

for (const [path, title] of routes) {
  test(`[014-AC4] ${path} открывается без горизонтальной прокрутки`, async ({ page, baseURL }) => {
    const username =
      path === '/login' || path === '/register' ? '' : await registerForTest(page.request)
    let target = path.replace('/profile/demo', '/profile/' + username)
    let heading = path.startsWith('/profile/') ? title.replace('demo', username) : title
    if (/^\/(p|stories|reels|direct)\/demo$/.test(path)) {
      const [url, name] = await openRecord(page, baseURL!, path, username)
      target = url
      heading = title.replace('demo', name)
    }
    const response = await page.goto(target)
    expect(response?.status()).toBe(200)
    await expect(page).toHaveURL(target)
    await expect(page.getByRole('heading', { level: 1, name: heading, exact: true })).toBeVisible()
    if (path === '/settings/profile') {
      await expect(page.getByRole('textbox', { name: 'Имя пользователя' })).toBeVisible()
      await expect(page.getByLabel('Новое фото')).toHaveCSS('width', '1px')
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
