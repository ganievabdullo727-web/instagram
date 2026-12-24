import { registerForTest } from './session.js'
import { expect, test } from '@playwright/test'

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
  ['/p/demo', 'Публикация demo'],
  ['/archive', 'Архив публикаций'],
  ['/explore', 'Интересное'],
  ['/saved', 'Сохранённое'],
  ['/create/story', 'Создать историю'],
  ['/create/reel', 'Создать Reel'],
  ['/stories/demo', 'Истории demo'],
  ['/archive/stories', 'Архив историй'],
  ['/reels', 'Reels'],
  ['/reels/demo', 'Reel demo'],
  ['/direct', 'Сообщения'],
  ['/direct/demo', 'Чат demo'],
  ['/notifications', 'Уведомления'],
  ['/settings/preferences', 'Язык и тема'],
]

for (const [path, title] of routes) {
  test(`[014-AC4] ${path} открывается без горизонтальной прокрутки`, async ({ page }) => {
    if (path !== '/login' && path !== '/register') await registerForTest(page.request)
    const response = await page.goto(path)
    expect(response?.status()).toBe(200)
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  })
}
