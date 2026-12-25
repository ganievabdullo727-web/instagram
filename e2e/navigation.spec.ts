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
