import { test, expect } from '@playwright/test'
import { registerForTest } from './session.js'
import { getReferenceErrors } from './reference-check.js'

const web =
  '[Web](../../docs/samples/014/feed-web-light.png) · 2026-12-23 · 1440×900 · RU · светлая'
const phone =
  '[iPhone](../../docs/samples/014/feed-iphone-dark.png) · 2026-12-23 · 390×844 · EN · тёмная'
function table(desktop = web, mobile = phone, state = 'Лента') {
  return `| Экран и состояние | Instagram Web | Instagram для iPhone |
| --- | --- | --- |
| ${state} | ${desktop} | ${mobile} |`
}

test('[014-AC1] два полных описания одного состояния', () => {
  expect(getReferenceErrors(table(), ['Лента'])).toEqual([])
})

test('[014-AC3] мобильный сайт не заменяет приложение', () => {
  expect(
    getReferenceErrors(table(web, phone.replace('iphone-', 'iphone-web-')), ['Лента']),
  ).toContain('Лента — iPhone: источник')
})

test('[014-AC1] отсутствие состояния, версии или поля в любой версии блокирует проверку', () => {
  expect(getReferenceErrors(table(web, phone, ''), ['Лента'])).not.toEqual([])
  expect(getReferenceErrors(table(), ['Лента', 'Поиск'])).not.toEqual([])
  for (const version of [web, phone]) {
    const fields = version.split(' · ')
    const incomplete = fields.map((el) => version.replace(el, 'нет'))
    for (const cell of ['нет', '', ...incomplete]) {
      const spec = version === web ? table(cell, phone) : table(web, cell)
      expect(getReferenceErrors(spec, ['Лента']), cell).not.toEqual([])
    }
  }
})

test('[014-AC8] с неизвестного адреса можно вернуться на главную', async ({ page }) => {
  await registerForTest(page.request)
  await page.goto('/missing-interface-page')
  await expect(page.getByRole('heading', { name: 'Страница не найдена' })).toBeVisible()
  await page.getByRole('link', { name: 'На главную' }).click()
  await expect(page).toHaveURL('/')
})
