import { test, expect } from '@playwright/test'
import { randomUUID } from 'node:crypto'

test('[001-AC6][001-AC7] гостю доступны только формы', async ({ page }) => {
  await page.goto('/direct')
  await expect(page).toHaveURL('/login')
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await page.getByRole('link', { name: 'Создать новый аккаунт' }).click()
  await expect(page).toHaveURL('/register')
})
test('[001-AC1][001-AC4][001-AC9][001-AC10] регистрация, пароль и два входа', async ({
  page,
  isMobile,
}) => {
  const username = 'test' + randomUUID().replaceAll('-', '').slice(0, 15)
  const email = username + '@example.test'
  const password = randomUUID()
  const next = randomUUID()
  await page.goto('/register')
  await page.getByLabel('Электронный адрес', { exact: true }).fill(email)
  await page.getByLabel('Имя и фамилия').fill('Demo')
  await page.getByLabel('Имя пользователя', { exact: true }).fill(username)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Создать', exact: true }).click()
  await expect(page).toHaveURL('/')
  await page.reload()
  await expect(page.getByRole('link', { name: 'Профиль', exact: true })).toHaveAttribute(
    'href',
    '/profile/' + username,
  )
  for (const id of [email, username]) {
    if (id === username) {
      await page.goto('/settings/password')
      await page.getByLabel('Текущий пароль', { exact: true }).fill(password)
      await page.getByLabel('Новый пароль', { exact: true }).fill(next)
      await page.getByLabel('Повторите новый пароль').fill(next)
      await page.getByRole('button', { name: 'Изменить пароль' }).click()
      await expect(page.getByText('Пароль изменён.')).toBeVisible()
    }
    if (isMobile) {
      await page.getByRole('link', { name: 'Профиль', exact: true }).click()
    } else {
      await page.getByRole('button', { name: 'Ещё' }).click()
    }
    await page.getByRole(isMobile ? 'link' : 'menuitem', { name: 'Настройки', exact: true }).click()
    await page.getByRole('button', { name: 'Выйти', exact: true }).click()
    await expect(page).toHaveURL('/login')
    await page.getByLabel('Имя пользователя или электронный адрес', { exact: true }).fill(id)
    await page.getByLabel('Пароль', { exact: true }).fill(id === email ? password : next)
    await page.getByRole('button', { name: 'Войти', exact: true }).click()
    await expect(page).toHaveURL('/')
    await expect(page.getByRole('link', { name: 'Профиль', exact: true })).toHaveAttribute(
      'href',
      '/profile/' + username,
    )
  }
})
