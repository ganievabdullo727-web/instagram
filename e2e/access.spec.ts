import { expect, test } from '@playwright/test'
import { registerForTest } from './session.js'

test('[003-AC2] [003-AC3] [003-AC4] [003-AC6] [003-AC7] [003-AC13] запрос, отказ, одобрение и отписка', async ({
  page,
  browser,
  baseURL,
}) => {
  const owner = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  try {
    const username = await registerForTest(owner.request)
    const reader = await registerForTest(page.request)
    await owner.goto('/settings/profile')
    await owner.getByRole('switch', { name: 'Закрытый аккаунт' }).click()
    await owner.getByRole('button', { name: 'Сохранить', exact: true }).click()
    await expect(owner.getByText('Сохранено', { exact: true })).toBeVisible()
    await page.goto('/profile/' + username)
    const follow = page.getByRole('button', { name: 'Подписаться', exact: true })
    const pending = page.getByRole('button', { name: 'Запрос отправлен' })
    await follow.click()
    await expect(pending).toBeVisible()
    await expect(page.getByText('Это закрытый профиль')).toBeVisible()
    await owner.goto('/profile/' + username)
    await owner.getByRole('link', { name: 'Запросы на подписку' }).click()
    await expect(owner.getByRole('link', { name: new RegExp(reader) })).toBeVisible()
    await owner.getByRole('button', { name: 'Удалить' }).click()
    await expect(owner.getByText('Нет запросов на подписку.')).toBeVisible()
    await page.reload()
    await follow.click()
    await expect(pending).toBeVisible()
    await owner.reload()
    await owner.getByRole('button', { name: 'Подтвердить' }).click()
    await expect(owner.getByText('Нет запросов на подписку.')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('link', { name: '1 подписчики' })).toBeVisible()
    await page.getByRole('button', { name: 'Подписки', exact: true }).click()
    await page.getByRole('button', { name: 'Отписаться' }).click()
    await expect(page.getByText('Это закрытый профиль')).toBeVisible()
    await expect(page.locator('span').filter({ hasText: /^0\s*подписчики$/ })).toHaveText(
      /0\s*подписчики/,
    )
    await follow.click()
    await pending.click()
    await page.getByRole('button', { name: 'Отменить запрос' }).click()
    await expect(follow).toBeVisible()
    await owner.reload()
    await expect(owner.getByText('Нет запросов на подписку.')).toBeVisible()
  } finally {
    await owner.close()
  }
})

test('[003-AC1] [003-AC15] [003-AC14] подписаться в ответ и удалить подписчика', async ({
  page,
  browser,
  baseURL,
}) => {
  const owner = await browser.newPage({ baseURL, viewport: page.viewportSize() })
  try {
    const username = await registerForTest(owner.request)
    const reader = await registerForTest(page.request)
    await page.goto('/profile/' + username)
    await page.getByRole('button', { name: 'Подписаться', exact: true }).click()
    await expect(page.getByRole('link', { name: '1 подписчики' })).toBeVisible()
    await owner.goto('/profile/' + reader)
    const back = owner.getByRole('button', { name: 'Подписаться в ответ' })
    await back.click()
    await expect(owner.getByRole('button', { name: 'Подписки', exact: true })).toBeVisible()
    await expect(back).toHaveCount(0)
    await owner.goto('/profile/' + username)
    await expect(owner.getByRole('link', { name: '1 подписки', exact: true })).toBeVisible()
    await owner.getByRole('link', { name: '1 подписчики' }).click()
    await owner.getByRole('button', { name: 'Удалить' }).click()
    await owner.getByRole('alertdialog').getByRole('button', { name: 'Удалить' }).click()
    await expect(owner.getByText('Пока нет подписчиков.')).toBeVisible()
    await page.reload()
    await expect(page.getByRole('link', { name: '0 подписчики' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Подписаться в ответ' })).toBeVisible()
  } finally {
    await owner.close()
  }
})
