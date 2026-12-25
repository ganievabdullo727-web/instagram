import { registerForTest } from './session.js'
import { test, expect } from '@playwright/test'

test('[014-AC6] общая оболочка доступна при первом открытии', async ({ request }) => {
  await registerForTest(request)
  const response = await request.get('/')
  expect(response.ok()).toBe(true)
  const html = await response.text()
  expect(html.includes('aria-label="Главное меню"')).toBe(true)
})

test('[014-AC6] все пункты открывают страницы своих модулей', async ({ page }) => {
  const username = await registerForTest(page.request)
  await page.goto('/')
  for (const [label, title] of [
    ['Поиск', 'Поиск'],
    ['Интересное', 'Интересное'],
    ['Reels', 'Reels'],
    ['Сообщения', 'Сообщения'],
    ['Уведомления', 'Уведомления'],
    ['Профиль', username],
    ['Главная', 'Instagram'],
  ]) {
    const link = page.getByRole('link', { name: label, exact: true })
    await link.click()
    await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible()
    await expect(link).toHaveAttribute('aria-current', 'page')
  }
  for (const [label, path] of [
    ['Публикация', '/create'],
    ['История', '/create/story'],
    ['Reel', '/create/reel'],
  ]) {
    await page.goto('/')
    await page.getByRole('button', { name: 'Создать', exact: true }).click()
    await page.getByRole('dialog').getByRole('link', { name: label, exact: true }).click()
    await expect(page).toHaveURL(path)
  }
})

test('[014-AC9] Escape закрывает выбор и возвращает фокус', async ({ page }) => {
  await registerForTest(page.request)
  await page.goto('/')
  const create = page.getByRole('button', { name: 'Создать', exact: true })
  await expect(create).toBeVisible()
  for (let i = 0; i < 12; i++) {
    await page.keyboard.press('Tab')
    if (await create.evaluate((el) => el.matches(':focus-visible'))) break
  }
  await expect(create).toBeFocused()
  await expect(create).not.toHaveCSS('box-shadow', 'none')
  await page.keyboard.press('Enter')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const close = dialog.getByRole('button', { name: 'Закрыть' })
  await expect(close).toBeVisible()
  if (page.viewportSize()?.width === 390) {
    const size = await close.boundingBox()
    expect(size?.width).toBeGreaterThanOrEqual(44)
    expect(size?.height).toBeGreaterThanOrEqual(44)
  }
  for (let i = 0; i < 5; i++) {
    await page.keyboard.press('Tab')
    await expect(dialog.locator(':focus')).toHaveCount(1)
  }
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await expect(create).toBeFocused()
})

test('[014-AC9] Tab последовательно проходит пункты главного меню с видимым фокусом', async ({
  page,
}) => {
  await registerForTest(page.request)
  await page.goto('/')
  const menu = page.getByRole('navigation', { name: 'Главное меню' })
  const items = menu.getByRole('link').or(menu.getByRole('button'))
  expect(await items.count()).toBeGreaterThan(1)

  const [first, ...rest] = await items.all()
  await first.focus()
  await expect(first).toBeFocused()
  await expect(first).not.toHaveCSS('box-shadow', 'none')
  for (const item of rest) {
    await page.keyboard.press('Tab')
    await expect(item).toBeFocused()
    await expect(item).not.toHaveCSS('box-shadow', 'none')
  }
})

test('[014-AC6] вход, регистрация и просмотр историй без меню', async ({ page }) => {
  for (const path of ['/login', '/register', '/stories/demo']) {
    if (path.startsWith('/stories/')) await registerForTest(page.request)
    await page.goto(path)
    await expect(page.getByRole('navigation')).toHaveCount(0)
  }
})

test('[014-AC9] дополнительные разделы на компьютере', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'На телефоне разделы будут в профиле владельца')
  await registerForTest(page.request)
  await page.goto('/')
  for (const [label, path] of [
    ['Настройки', '/settings'],
    ['Архив', '/archive'],
    ['Сохранённое', '/saved'],
  ]) {
    const more = page.getByRole('button', { name: 'Ещё' })
    await page.getByRole('link', { name: 'Профиль', exact: true }).focus()
    await page.keyboard.press('Tab')
    await expect(page.getByRole('button', { name: 'Переключить тему' })).toBeFocused()
    await page.keyboard.press('Tab')
    await expect(more).toBeFocused()
    await page.keyboard.press('Enter')
    const menu = page.getByRole('menu')
    await expect(menu).toBeVisible()
    await menu.press('Home')
    await expect(menu.getByRole('menuitem', { name: 'Настройки', exact: true })).toBeFocused()
    const item = menu.getByRole('menuitem', { name: label, exact: true })
    if (label !== 'Настройки') {
      await page.keyboard.press('ArrowDown')
      await expect(menu.getByRole('menuitem', { name: 'Архив', exact: true })).toBeFocused()
    }
    if (label === 'Сохранённое') await page.keyboard.press('ArrowDown')
    await expect(item).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(path)
  }
})

test('[014-AC6] [014-AC9] боковая панель раскрывается мышью и клавиатурой', async ({
  page,
  isMobile,
}) => {
  const username = await registerForTest(page.request)
  await page.goto('/profile/' + username)
  const sidebar = page.getByRole('complementary')
  const menu = page.getByRole('navigation', { name: 'Главное меню' })

  if (isMobile) {
    await expect(sidebar).toBeHidden()
    await expect(menu.getByRole('link', { name: 'Профиль', exact: true })).toBeVisible()
    return
  }

  const searchLabel = sidebar.getByText('Поиск', { exact: true })
  const pageContent = page.getByRole('main')
  const search = sidebar.getByRole('link', { name: 'Поиск', exact: true })
  for (const width of [1440, 1100]) {
    await page.setViewportSize({ width, height: 900 })
    await page.mouse.move(500, 300)
    await expect(searchLabel).toBeHidden()
    await expect(sidebar).toHaveCSS('width', '72px')
    const original = await pageContent.boundingBox()
    if (!original) throw new Error('Содержимое страницы не видно')

    await search.hover()
    await expect(sidebar).toHaveCSS('width', '244px')
    await expect(searchLabel).toBeVisible()
    const expanded = await sidebar.boundingBox()
    if (!expanded) throw new Error('Боковая панель не видна')
    expect(original.x).toBeGreaterThanOrEqual(expanded.x + expanded.width)
    expect((await pageContent.boundingBox())?.x).toBe(original.x)
    await page.mouse.move(500, 300)
    await expect(sidebar).toHaveCSS('width', '72px')
    await expect(searchLabel).toBeHidden()
  }

  await sidebar.getByRole('link', { name: 'Главная', exact: true }).focus()
  await page.keyboard.press('Tab')
  await expect(search).toBeFocused()
  await expect(searchLabel).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL('/search')
})

test('[014-AC6] раскрытая панель не перекрывает список диалогов', async ({ page, isMobile }) => {
  await registerForTest(page.request)
  await page.goto('/direct')
  const dialogs = page.getByRole('region', { name: 'Диалоги' })
  await expect(dialogs.getByRole('heading', { name: 'Сообщения' })).toBeVisible()

  if (isMobile) {
    await expect(page.getByRole('complementary')).toBeHidden()
    await expect(dialogs).toBeInViewport()
    return
  }

  const sidebar = page.getByRole('complementary')
  for (const width of [1440, 1100]) {
    await page.setViewportSize({ width, height: 900 })
    await page.mouse.move(600, 300)
    await expect(sidebar).toHaveCSS('width', '72px')
    const collapsed = await sidebar.boundingBox()
    const original = await dialogs.boundingBox()
    if (!collapsed || !original) throw new Error('Панель или список скрыты')
    expect(original.x).toBeCloseTo(collapsed.x + collapsed.width)

    await sidebar.getByRole('link', { name: 'Сообщения' }).hover()
    await expect(sidebar).toHaveCSS('width', '244px')
    const panel = await sidebar.boundingBox()
    const list = await dialogs.boundingBox()
    if (!panel || !list) throw new Error('Панель или список скрыт')
    expect(list.x).toBeCloseTo(panel.x + panel.width)
    expect(list.x).toBeGreaterThan(original.x)
    await page.mouse.move(600, 300)
    await expect(sidebar).toHaveCSS('width', '72px')
    expect((await dialogs.boundingBox())?.x).toBe(original.x)
  }
})

test('[015-AC5] быстрый переключатель темы сохраняет выбор', async ({ page }) => {
  await registerForTest(page.request)
  await page.emulateMedia({ colorScheme: 'light' })
  await page.goto('/settings')
  await expect(page.locator('html')).toHaveClass(/\blight\b/)
  const toggle = page.getByRole('button', { name: 'Переключить тему' })
  await toggle.click()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/\bdark\b/)
  await toggle.click()
  await expect(page.locator('html')).toHaveClass(/\blight\b/)
})
