import { expect, test } from '@playwright/test'
import type { APIRequestContext, Route } from '@playwright/test'
import type { Post } from '@instagram/shared'
import { randomUUID } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { prisma } from '../apps/backend/src/lib/prisma.js'
import { mediaFolder } from '../apps/backend/src/modules/media/media.service.js'
import { registerForTest } from './session.js'

async function publish(owner: APIRequestContext, photo: Buffer, caption: string): Promise<Post> {
  const file = await owner.post('/api/media?purpose=POST', {
    data: photo,
    headers: { 'Content-Type': 'image/png' },
  })
  expect(file.status()).toBe(201)
  const result = await owner.post('/api/posts', {
    data: { mediaIds: [(await file.json()).mediaId], caption },
  })
  expect(result.status()).toBe(201)
  return result.json()
}

test('[007-AC1][007-AC2][007-AC3][006-AC10] лента и возврат из архива на прежнее место', async ({
  page,
}, info) => {
  const username = await registerForTest(page.request)
  const photo = await page.screenshot()
  const first = await publish(page.request, photo, 'Первый ' + username)
  const other = await publish(page.request, photo, 'Второй ' + username)
  const third = await publish(page.request, photo, 'Третий ' + username)
  await page.goto('/')
  const cards = page.getByRole('article')
  await expect(cards.nth(0)).toContainText(third.caption)
  await expect(cards.nth(1)).toContainText(other.caption)
  await expect(cards.nth(2)).toContainText(first.caption)
  const archive = '/api/posts/' + other.id + '/archive'
  expect((await page.request.put(archive)).status()).toBe(204)
  await page.reload()
  await expect(cards.nth(1)).toContainText(first.caption)
  await expect(cards.filter({ hasText: other.caption })).toHaveCount(0)
  expect((await page.request.delete(archive)).status()).toBe(204)
  await page.reload()
  await expect(cards.nth(1)).toContainText(other.caption)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await expect(cards.first().getByRole('status')).toHaveCount(0)
  await page.screenshot({ path: info.outputPath('feed.png') })
})

test('[007-AC4][007-AC5][007-AC11][007-AC15] лайк одной карточки, повтор, список и потеря доступа', async ({
  page,
  playwright,
  baseURL,
}, info) => {
  const viewer = await registerForTest(page.request)
  const owner = await playwright.request.newContext({ baseURL })
  try {
    await registerForTest(owner)
    const photo = await page.screenshot()
    const neighborPost = await publish(owner, photo, 'Соседний пост ' + viewer)
    const post = await publish(owner, photo, 'Лайк на фото ' + viewer)
    const path = '/api/posts/' + post.id
    await page.goto('/')
    const current = page.getByRole('article').filter({ hasText: post.caption })
    const neighbor = page.getByRole('article').filter({ hasText: neighborPost.caption })
    const like = current.getByRole('button', { name: 'Нравится', exact: true })
    const unlike = current.getByRole('button', { name: 'Больше не нравится' })
    const count = current.getByRole('button', { name: 'Отметки «Нравится»' })
    const pending: Route[] = []
    await page.route(
      '**' + path + '/like',
      (route) => {
        pending.push(route)
      },
      { times: 1 },
    )
    await like.click()
    await expect(like).toBeDisabled()
    await expect(neighbor.getByRole('button', { name: 'Нравится', exact: true })).toBeEnabled()
    await expect.poll(() => pending.length).toBe(1)
    await pending[0].fulfill({ status: 500, json: { code: 'SERVER_ERROR' } })
    await expect(current.getByRole('alert')).toBeVisible()
    await expect(count).toHaveText('0')
    await like.click()
    await expect(unlike).toBeVisible()
    await expect(count).toHaveText('1')
    await page.reload()
    await expect(unlike).toBeVisible()
    await count.click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText(viewer, { exact: true })).toBeVisible()
    await page.screenshot({ path: info.outputPath('likes.png') })
    await page.keyboard.press('Escape')
    await unlike.click()
    await expect(count).toHaveText('0')
    await like.click()
    await expect(unlike).toBeVisible()
    await expect(count).toHaveText('1')
    expect((await owner.patch(path, { data: { hideLikes: true } })).status()).toBe(204)
    await count.click()
    await expect(count).toHaveCount(0)
    await expect(dialog).toHaveCount(0)
    expect((await owner.put(path + '/archive')).status()).toBe(204)
    await unlike.click()
    await expect(current).toHaveCount(0)
  } finally {
    await owner.dispose()
  }
})

test('[007-AC6][007-AC7][007-AC8][007-AC9][007-AC10][007-AC12][006-AC6] комментарии в двух сеансах', async ({
  page,
  playwright,
  baseURL,
}, info) => {
  await registerForTest(page.request)
  const owner = await playwright.request.newContext({ baseURL })
  try {
    const name = await registerForTest(owner)
    const post = await publish(owner, await page.screenshot(), 'Обсуждение ' + name)
    const path = '/api/posts/' + post.id
    await page.goto('/')
    await page
      .getByRole('article')
      .filter({ hasText: post.caption })
      .getByRole('link', { name: 'Комментарии' })
      .click()
    await expect(page).toHaveURL('/p/' + post.id + '#comments')
    const comments = page.getByRole('region', { name: 'Комментарии' })
    const field = comments.getByRole('textbox', { name: 'Добавьте комментарий' })
    const publishButton = comments.getByRole('button', { name: 'Опубликовать', exact: true })
    await field.fill('Мой текст')
    await publishButton.click()
    await expect(comments.getByText('Мой текст', { exact: false })).toBeVisible()
    const root = (await (await owner.get(path + '/comments')).json()).items[0]
    expect((await owner.delete('/api/comments/' + root.id)).status()).toBe(404)
    expect(
      (
        await owner.post(path + '/comments', { data: { text: 'Чужой ответ', parentId: root.id } })
      ).status(),
    ).toBe(201)
    await page.reload()
    await comments.getByRole('button', { name: 'Показать ответы' }).click()
    await expect(comments.getByText('Чужой ответ', { exact: false })).toBeVisible()
    await expect(comments.getByRole('button', { name: 'Удалить комментарий' })).toHaveCount(1)
    await comments.getByRole('button', { name: 'Нравится комментарий', exact: true }).last().click()
    await expect(comments.getByRole('button', { name: 'Снять лайк с комментария' })).toBeVisible()
    await page.screenshot({ path: info.outputPath('comments.png') })
    await comments.getByRole('button', { name: 'Удалить комментарий' }).click()
    await page
      .getByRole('alertdialog')
      .getByRole('button', { name: 'Удалить', exact: true })
      .click()
    await expect(comments.getByText('Мой текст', { exact: false })).toHaveCount(0)
    await expect(comments.getByText('Чужой ответ', { exact: false })).toBeVisible()
    await page.reload()
    await expect(comments.getByText('Чужой ответ', { exact: false })).toBeVisible()
    await expect(comments.getByRole('button', { name: 'Снять лайк с комментария' })).toBeVisible()
    await comments.getByRole('button', { name: 'Снять лайк с комментария' }).click()
    await expect(
      comments.getByRole('button', { name: 'Нравится комментарий', exact: true }),
    ).toBeVisible()
    await comments.getByRole('button', { name: 'Ответить' }).click()
    await comments.getByRole('textbox', { name: 'Ваш ответ' }).fill('Мой ответ')
    await publishButton.first().click()
    await expect(comments.getByText('Мой ответ', { exact: false })).toBeVisible()
    expect((await owner.patch(path, { data: { commentsDisabled: true } })).status()).toBe(204)
    await field.fill('Старая вкладка')
    await publishButton.click()
    await expect(comments).toHaveCount(0)
    await page.reload()
    await expect(page.getByRole('article')).toBeVisible()
    await expect(comments).toHaveCount(0)
    expect((await owner.patch(path, { data: { commentsDisabled: false } })).status()).toBe(204)
    await page.reload()
    await comments.getByRole('button', { name: 'Показать ответы' }).click()
    await expect(comments.getByText('Мой ответ', { exact: false })).toBeVisible()
    expect((await owner.put(path + '/archive')).status()).toBe(204)
    await field.fill('Нет доступа')
    await publishButton.click()
    await expect(page.getByRole('article')).toHaveCount(0)
    await expect(page.getByText('Чужой ответ', { exact: false })).toHaveCount(0)
  } finally {
    await owner.dispose()
  }
})

test('[007-AC13] прокрутка, повтор после ошибки и догрузка комментариев без повторов', async ({
  page,
}) => {
  await registerForTest(page.request)
  const photo = await page.screenshot()
  const posts: Post[] = []
  for (const index of Array.from({ length: 21 }, (_, index) => index)) {
    posts.push(await publish(page.request, photo, 'Страница ' + index))
  }
  const post = posts[20]
  const path = '/api/posts/' + post.id + '/comments'
  for (const index of Array.from({ length: 21 }, (_, index) => index)) {
    expect(
      (await page.request.post(path, { data: { text: 'Комментарий ' + index } })).status(),
    ).toBe(201)
  }
  await page.route(
    '**/api/feed?*',
    (route) => route.fulfill({ status: 500, json: { code: 'SERVER_ERROR' } }),
    { times: 1 },
  )
  await page.goto('/')
  const feed = page.getByRole('region', { name: 'Лента' })
  await expect(feed.getByRole('article')).toHaveCount(20)
  await feed.getByRole('button', { name: 'Следующие публикации' }).scrollIntoViewIfNeeded()
  await feed.getByRole('button', { name: 'Повторить' }).click()
  await expect(feed.getByText('Страница 0', { exact: true })).toHaveCount(1)
  await expect(feed.getByText('Страница 1', { exact: true })).toHaveCount(1)
  await page.goto('/p/' + post.id)
  const comments = page.getByRole('region', { name: 'Комментарии' })
  await page.route(
    '**' + path + '?*',
    (route) => route.fulfill({ status: 500, json: { code: 'SERVER_ERROR' } }),
    { times: 1 },
  )
  await comments.getByRole('button', { name: 'Показать ещё' }).click()
  await comments.getByRole('button', { name: 'Повторить' }).click()
  await expect(comments.getByRole('button', { name: 'Ответить' })).toHaveCount(21)
  await expect(comments.getByRole('button', { name: 'Показать ещё' })).toHaveCount(0)
})

for (const kind of ['IMAGE', 'VIDEO'] as const) {
  test(
    '[007-AC4][007-AC14] двойное нажатие на ' + kind + ' сохраняет один лайк',
    async ({ page, isMobile }, info) => {
      const username = await registerForTest(page.request)
      const caption = (kind === 'IMAGE' ? 'Фото ' : 'Видео ') + username
      if (kind === 'IMAGE') {
        await publish(page.request, await page.screenshot(), caption)
      } else {
        // Пока 013 принимает только фото, проверяем уже сохранённое видео.
        const me = await page.request.get('/api/auth/me')
        expect(me.status()).toBe(200)
        const fileName = randomUUID()
        const clip = await readFile(new URL('./007-video.mp4', import.meta.url))
        await writeFile(mediaFolder + fileName, clip, { flag: 'wx' })
        const video = await prisma.media.create({
          data: {
            ownerId: (await me.json()).id,
            kind: 'VIDEO',
            purpose: 'POST',
            fileName,
            mimeType: 'video/mp4',
            size: clip.length,
          },
        })
        const result = await page.request.post('/api/posts', {
          data: { mediaIds: [video.id], caption },
        })
        expect(result.status()).toBe(201)
      }

      await page.goto('/')
      const card = page.getByRole('article').filter({ hasText: caption })
      const file =
        kind === 'IMAGE' ? card.getByRole('img', { name: caption }) : card.getByLabel(caption)
      const like = card.getByRole('button', { name: 'Нравится', exact: true })
      const unlike = card.getByRole('button', { name: 'Больше не нравится' })
      const count = card.getByRole('button', { name: 'Отметки «Нравится»' })
      await expect(count).toHaveText('0')
      if (kind === 'VIDEO') {
        await expect.poll(() => file.evaluate((el: HTMLVideoElement) => el.videoWidth)).toBe(320)
      }
      for (const step of ['first', 'repeat', 'button']) {
        if (step === 'button') {
          await unlike.click()
          await expect(count).toHaveText('0')
          await like.click()
          await expect(unlike).toBeVisible()
        }
        await card.evaluate((el) => {
          el.addEventListener('animationstart', (event) => {
            if (event.target instanceof SVGElement) el.setAttribute('data-heart', 'visible')
          })
        })
        const area = { position: { x: 72, y: 85 } }
        if (isMobile) {
          await file.tap(area)
          await file.tap(area)
        } else {
          await file.dblclick(area)
        }
        await expect(card).toHaveAttribute('data-heart', 'visible')
        await expect(unlike).toBeVisible()
        await expect(count).toHaveText('1')
        if (step === 'first') await page.screenshot({ path: info.outputPath(kind + '.png') })
        expect(await page.evaluate(() => document.fullscreenElement === null)).toBe(true)
        await page.reload()
        await expect(unlike).toBeVisible()
        await expect(count).toHaveText('1')
      }
    },
  )
}
