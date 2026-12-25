import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test('[004-AC1] [004-AC2] [004-AC3] [004-AC4] [004-AC5] [004-AC6] профиль и личная история поиска', async ({
  page,
  browser,
  baseURL,
}, info) => {
  const other = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  try {
    const username = await registerForTest(other.request)
    const reader = await registerForTest(page.request)
    const otherQuery = 'Запрос другого аккаунта'
    const otherSearch = await other.request.get('/api/search/users', { params: { q: otherQuery } })
    expect(otherSearch.status()).toBe(200)

    await page.goto('/search')
    const field = page.getByRole('searchbox', { name: 'Поиск пользователей' })
    await field.fill(username)
    const found = page.getByRole('link', { name: new RegExp(username) })
    await expect(found).toBeVisible()
    await page.getByRole('button', { name: 'Очистить запрос' }).click()
    await expect(page.getByText('История поиска пуста.')).toBeVisible()

    await field.fill(username)
    const savedSearch = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/search/users' &&
        !new URL(response.url()).searchParams.has('preview'),
    )
    await field.press('Enter')
    expect((await savedSearch).status()).toBe(200)
    await found.click()
    await expect(page).toHaveURL('/profile/' + username)
    await expect(page.getByRole('heading', { name: username, exact: true })).toBeVisible()

    await page.goBack()
    await field.fill(reader)
    await expect(page.getByRole('link', { name: new RegExp(reader) })).toBeVisible()
    await page.getByRole('button', { name: 'Найти', exact: true }).click()
    await page.getByRole('button', { name: 'Очистить запрос' }).click()
    await expect(page.getByRole('button', { name: reader, exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: username, exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: otherQuery, exact: true })).toHaveCount(0)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await page.screenshot({ path: info.outputPath('search-history.png') })

    const remove = page.getByRole('button', { name: 'Удалить запрос «' + username + '»' })
    await remove.focus()
    await page.keyboard.press('Enter')
    await expect(remove).toHaveCount(0)
    await expect(page.getByRole('alertdialog')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'История поиска' })).toBeFocused()
    await page.reload()
    await expect(page.getByRole('button', { name: reader, exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: username, exact: true })).toHaveCount(0)
    const clear = page.getByRole('button', { name: 'Очистить всё' })
    const clearDialog = page.getByRole('alertdialog')
    await clear.click()
    await expect(clearDialog.getByRole('button', { name: 'Отмена' })).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(clear).toBeFocused()
    await expect(page.getByRole('button', { name: reader, exact: true })).toBeVisible()
    await page.keyboard.press('Space')
    await expect(clearDialog).toBeVisible()
    await page.screenshot({ path: info.outputPath('search-clear.png') })
    await clearDialog.getByRole('button', { name: 'Очистить' }).click()
    await expect(page.getByText('История поиска пуста.')).toBeVisible()
    await page.reload()
    await expect(page.getByText('История поиска пуста.')).toBeVisible()

    await other.goto('/search')
    await expect(other.getByRole('button', { name: otherQuery, exact: true })).toBeVisible()
    await expect(other.getByRole('button', { name: reader, exact: true })).toHaveCount(0)

    const fullName = 'Закрытый профиль ' + username
    const saved = await other.request.patch('/api/me/profile', {
      data: {
        username,
        fullName,
        bio: '',
        website: '',
        gender: null,
        isPrivate: true,
        avatarId: null,
      },
    })
    expect(saved.status()).toBe(204)
    await field.fill(fullName)
    const closedProfile = page.getByRole('link', { name: new RegExp(username) })
    await expect(closedProfile).toBeVisible()
    await field.fill('нет совпадений ' + username)
    await expect(page.getByText('Ничего не найдено.')).toBeVisible()
    await expect(closedProfile).toHaveCount(0)
    await field.fill(fullName)
    await closedProfile.click()
    await expect(page.getByText('Это закрытый профиль')).toBeVisible()
  } finally {
    await other.close()
  }
})
