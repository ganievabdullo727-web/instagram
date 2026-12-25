import { expect, test } from '@playwright/test'
import type { Post } from '@instagram/shared'
import { readFile } from 'node:fs/promises'
import { registerForTest } from './session.js'

test.beforeEach(async ({ page }) => {
  await registerForTest(page.request)
})

test('[006-AC1][006-AC4] после отказа 013 можно опубликовать одно фото без описания', async ({
  page,
}) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const input = dialog.locator('input[type=file]')
  const photo = { name: 'photo.png', mimeType: 'image/png', buffer: await page.screenshot() }
  await input.setInputFiles([photo, { ...photo, name: 'bad.png', buffer: Buffer.from('bad') }])
  await expect(dialog.getByRole('alert')).toContainText('bad.png')
  const next = dialog.getByRole('button', { name: 'Далее' })
  await expect(next).toHaveCount(0)

  await input.setInputFiles(photo)
  await next.click()
  await dialog.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/p\/[^/]+$/)
  const files = page.getByRole('group', { name: 'Файлы публикации' })
  await expect(files.getByRole('img')).toHaveCount(1)
  await expect(files.getByRole('status')).toHaveCount(0)
})

test('[006-AC2] порядок фото из 013 после перезагрузки', async ({ page }, info) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  const title = dialog.getByRole('heading', { level: 1, name: 'Создать публикацию' })
  await expect(title).toHaveText('Создание публикации')
  await expect(title).toBeVisible()
  const first = await page.screenshot()
  const second = await title.screenshot()
  const upload = page.waitForResponse(
    (el) => el.url().includes('/api/media?purpose=POST') && el.request().method() === 'POST',
  )
  await dialog.locator('input[type=file]').setInputFiles([
    { name: 'page.png', mimeType: 'image/png', buffer: first },
    { name: 'title.png', mimeType: 'image/png', buffer: second },
  ])
  expect((await upload).status()).toBe(201)
  const preview = dialog.getByRole('group', { name: 'Файлы публикации' })
  await expect(preview.getByRole('img')).toHaveCount(2)
  await preview.getByRole('button', { name: 'Следующий файл' }).click()
  const secondFile = dialog.getByRole('button', { name: 'Файл 2 из 2' })
  await expect(secondFile).toHaveAttribute('aria-current', 'true')
  await dialog.getByRole('button', { name: 'Далее' }).click()
  await expect(secondFile).toHaveAttribute('aria-current', 'true')
  await expect(preview.getByRole('img').last()).toBeInViewport()
  const caption = 'Два фото по порядку'
  await dialog.getByRole('textbox', { name: 'Описание' }).fill(caption)
  await dialog.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/p\/[^/]+$/)
  await page.reload()

  const post = page.getByRole('article')
  await expect(post.getByText(caption)).toBeVisible()
  const files = post.getByRole('group', { name: 'Файлы публикации' })
  await expect(files.getByRole('img', { name: caption })).toHaveCount(2)
  const media = await files.boundingBox()
  const text = await post.getByText(caption).boundingBox()
  if (!media || !text) throw new Error('Не видны файлы или подпись поста')
  if (page.viewportSize()?.width === 1440) {
    expect(text.x).toBeGreaterThanOrEqual(media.x + media.width)
    expect(text.y).toBeLessThan(media.y + media.height)
  } else {
    expect(text.y).toBeGreaterThanOrEqual(media.y + media.height)
  }
  await expect(post.getByRole('button', { name: 'Файл 1 из 2' })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await files.getByRole('button', { name: 'Следующий файл' }).click()
  await expect(post.getByRole('button', { name: 'Файл 2 из 2' })).toHaveAttribute(
    'aria-current',
    'true',
  )
  await expect(files.getByRole('status')).toHaveCount(0)
  expect(await files.evaluate((el) => el.scrollLeft > 0)).toBe(true)
  await page.screenshot({ path: info.outputPath('post.png') })
  await post.getByRole('button', { name: 'Файл 1 из 2' }).click()
  await expect(post.getByRole('button', { name: 'Файл 1 из 2' })).toHaveAttribute(
    'aria-current',
    'true',
  )
  const heights = await files.evaluate((el) =>
    Array.from(el.querySelectorAll('img')).map((item) => item.naturalHeight),
  )
  expect(heights[0]).toBeGreaterThan(heights[1])
  expect(heights[1]).toBeGreaterThan(0)
})

test('[006-AC4] ошибка добавления файла блокирует переход до исправления', async ({ page }) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  const file = { name: 'photo.png', mimeType: 'image/png', buffer: await page.screenshot() }
  const input = dialog.locator('input[type=file]')
  await input.setInputFiles(file)
  const next = dialog.getByRole('button', { name: 'Далее' })
  await expect(next).toBeEnabled()
  await input.setInputFiles([
    { ...file, name: 'second.png' },
    { ...file, name: 'bad.png', buffer: Buffer.from('bad') },
  ])
  await expect(dialog.getByRole('alert')).toContainText('bad.png')
  await expect(next).toHaveCount(0)
  await expect(dialog.getByRole('img', { name: 'photo.png' })).toHaveCount(0)

  await input.setInputFiles({ ...file, name: 'retry.png' })
  await expect(next).toBeEnabled()
  await expect(dialog.getByRole('alert')).toHaveCount(0)
  await next.click()
  await expect(dialog.getByRole('textbox', { name: 'Описание' })).toBeVisible()
})

test('[006-AC13] закрытие пустой формы, отмена и удаление черновика', async ({ page }, info) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible({ timeout: 3000 })
  const title = dialog.getByRole('heading', { level: 1, name: 'Создать публикацию' })
  await expect(title).toHaveText('Создание публикации')
  await expect(title).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('create.png') })

  const file = await page.screenshot()
  await page.locator('input[type=file]').setInputFiles({
    name: 'photo.png',
    mimeType: 'image/png',
    buffer: file,
  })
  await page.getByRole('button', { name: 'Далее' }).click()
  const caption = page.getByRole('textbox', { name: 'Описание' })
  await caption.fill('Тестовая подпись')
  await page.keyboard.press('Escape')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Отмена' }).click()
  await expect(caption).toHaveValue('Тестовая подпись')
  await expect(dialog.getByRole('img', { name: 'photo.png' })).toBeVisible()
  await page.keyboard.press('Escape')
  await page.getByRole('alertdialog').getByRole('button', { name: 'Удалить черновик' }).click()
  await expect(page).toHaveURL('/')
  await page.goto('/create')
  await expect(dialog.getByRole('img', { name: 'photo.png' })).toHaveCount(0)
  await dialog.getByRole('button', { name: 'Закрыть' }).click()
  await expect(page).toHaveURL('/')
})

test('[006-AC3][006-AC4] чужой файл в середине не привязывает остальные фото', async ({
  page,
  playwright,
  baseURL,
}) => {
  const owner = page.request
  const viewer = await playwright.request.newContext({ baseURL })
  try {
    await registerForTest(viewer)
    const photo = await page.screenshot()
    let mediaIds: string[] = []
    for (const user of [owner, viewer, owner]) {
      const upload = await user.post('/api/media?purpose=POST', {
        headers: { 'Content-Type': 'image/png' },
        data: photo,
      })
      expect(upload.status()).toBe(201)
      mediaIds = [...mediaIds, (await upload.json()).mediaId]
    }
    const publish = (ids: string[]) =>
      owner.post('/api/posts', { data: { mediaIds: ids, caption: '' } })
    expect((await publish([])).status()).toBe(400)
    expect((await publish(mediaIds)).status()).toBe(404)
    expect((await viewer.get('/api/media/' + mediaIds[0])).status()).toBe(404)
    expect((await publish([mediaIds[0], mediaIds[2]])).status()).toBe(201)
  } finally {
    await viewer.dispose()
  }
})

test('[006-AC5][006-AC7][006-AC8][006-AC9][006-AC10][006-AC11] доступ к посту и фото после архива и удаления', async ({
  page,
  playwright,
  baseURL,
}) => {
  const owner = page.request
  const viewer = await playwright.request.newContext({ baseURL })
  try {
    await registerForTest(viewer)
    await page.goto('/create')
    const photo = await page.screenshot()
    for (const archived of [false, true]) {
      let mediaIds: string[] = []
      for (let i = 0; i < 2; i++) {
        const uploaded = await owner.post('/api/media?purpose=POST', {
          headers: { 'Content-Type': 'image/png' },
          data: photo,
        })
        expect(uploaded.status()).toBe(201)
        mediaIds = [...mediaIds, (await uploaded.json()).mediaId]
      }
      const created = await owner.post('/api/posts', { data: { mediaIds, caption: 'Фото' } })
      expect(created.status()).toBe(201)
      const post = await created.json()
      const path = '/api/posts/' + post.id
      const archive = '/api/me/archive'
      expect((await viewer.get(path)).status()).toBe(200)
      expect((await viewer.patch(path, { data: { caption: 'Чужая правка' } })).status()).toBe(404)
      expect((await viewer.put(path + '/archive')).status()).toBe(404)
      expect((await viewer.delete(path)).status()).toBe(404)
      const swap = { mediaIds: [mediaIds[1], mediaIds[0]] }
      expect((await owner.patch(path, { data: swap })).status()).toBe(400)
      expect((await owner.patch(path, { data: { caption: 'Новая подпись' } })).status()).toBe(204)
      expect(await (await viewer.get(path)).json()).toMatchObject({
        caption: 'Новая подпись',
        media: post.media,
      })
      for (const id of mediaIds) expect((await viewer.get('/api/media/' + id)).status()).toBe(200)

      expect((await owner.put(path + '/archive')).status()).toBe(204)
      expect((await viewer.delete(path + '/archive')).status()).toBe(404)
      expect((await viewer.get(path)).status()).toBe(404)
      expect((await viewer.delete(path)).status()).toBe(404)
      expect((await (await owner.get(archive)).json()).items).toMatchObject([{ id: post.id }])
      for (const id of mediaIds) {
        expect((await viewer.get('/api/media/' + id)).status()).toBe(404)
        expect((await owner.get('/api/media/' + id)).status()).toBe(200)
      }
      if (!archived) {
        expect((await owner.delete(path + '/archive')).status()).toBe(204)
        expect(await (await viewer.get(path)).json()).toMatchObject({
          createdAt: post.createdAt,
          media: post.media,
          archived: false,
        })
      }

      expect((await owner.delete(path)).status()).toBe(204)
      expect((await owner.delete(path)).status()).toBe(404)
      expect((await (await owner.get(archive)).json()).items).toEqual([])
      for (const user of [owner, viewer]) {
        expect((await user.get(path)).status()).toBe(404)
        for (const id of mediaIds) expect((await user.get('/api/media/' + id)).status()).toBe(404)
      }
      const reused = await owner.post('/api/posts', { data: { mediaIds, caption: '' } })
      expect(reused.status()).toBe(404)
    }
  } finally {
    await viewer.dispose()
  }
})

test('[006-AC12] зритель копирует ссылку, которая перестаёт открывать архивный пост', async ({
  page,
  browser,
  baseURL,
}, info) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'example.png',
    mimeType: 'image/png',
    buffer: await page.screenshot(),
  })
  await dialog.getByRole('button', { name: 'Далее' }).click()
  await dialog.getByRole('textbox', { name: 'Описание' }).fill('Проверка доступа по ссылке')
  await dialog.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/p\/[^/]+$/)
  const link = page.url()
  const viewer = await browser.newPage({ baseURL })
  try {
    await registerForTest(viewer.request)
    await viewer.context().grantPermissions(['clipboard-read', 'clipboard-write'])
    await viewer.goto(link)
    await viewer.getByRole('button', { name: 'Поделиться' }).click()
    const share = viewer.getByRole('dialog', { name: 'Поделиться' })
    await expect(share).toBeVisible()
    await expect(share.getByRole('textbox', { name: 'Поиск' })).toBeVisible()
    await viewer.screenshot({ path: info.outputPath('share.png') })
    await share.getByRole('button', { name: 'Копировать ссылку' }).click()
    await expect(share).toHaveCount(0)
    const copied = await viewer.evaluate(() => navigator.clipboard.readText())
    expect(copied).toBe(link)
    const path = new URL(link).pathname.replace('/p/', '/api/posts/')
    expect((await page.request.put(path + '/archive')).status()).toBe(204)
    expect((await viewer.request.get(path)).status()).toBe(404)
    await viewer.goto(copied)
    await expect(viewer.getByRole('article')).toHaveCount(0)
    await expect(viewer.getByText('Проверка доступа по ссылке')).toHaveCount(0)
  } finally {
    await viewer.close()
  }
})

test('[006-AC5][006-AC6][006-AC9][006-AC10][006-AC11] автор управляет постом из архива', async ({
  page,
  isMobile,
}, info) => {
  await page.goto('/create')
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.locator('input[type=file]').setInputFiles({
    name: 'archive.png',
    mimeType: 'image/png',
    buffer: await page.screenshot(),
  })
  await dialog.getByRole('button', { name: 'Далее' }).click()
  await dialog.getByRole('textbox', { name: 'Описание' }).fill('В архив')
  await dialog.getByRole('button', { name: 'Поделиться' }).click()
  await expect(page).toHaveURL(/\/p\/[^/]+$/)
  const url = page.url()
  const before = await (await page.request.get('/api/feed')).json()
  const menu = page.getByRole('button', { name: 'Меню публикации' })
  const action = isMobile ? 'menuitem' : 'button'
  await menu.click()
  await page.getByRole(action, { name: 'Редактировать', exact: true }).click()
  await dialog.getByRole('textbox').fill('Исправленное описание')
  await dialog.getByRole('button', { name: 'Готово' }).click()
  await expect(page.getByText('Исправленное описание', { exact: true })).toBeVisible()
  await menu.click()
  await page.getByRole(action, { name: 'Скрыть число отметок' }).click()
  await menu.click()
  await page.getByRole(action, { name: 'Выключить комментарии' }).click()
  await menu.click()
  await page.getByRole(action, { name: 'Архивировать' }).click()
  await expect(page).toHaveURL('/archive')
  const tile = page.getByRole('link', { name: 'Публикация', exact: true })
  await expect(tile).toHaveAttribute('href', new URL(url).pathname)
  await expect(page.getByText('Видно только вам')).toBeVisible()
  const hidden = await (await page.request.get('/api/feed')).json()
  expect(hidden.items).not.toContainEqual(expect.objectContaining({ id: before.items[0].id }))
  await page.screenshot({ path: info.outputPath('archive.png') })
  await tile.click()
  await menu.click()
  await expect(page.getByRole(action, { name: 'Показывать число отметок' })).toBeVisible()
  await expect(page.getByRole(action, { name: 'Включить комментарии' })).toBeVisible()
  await page.getByRole(action, { name: 'Восстановить' }).click()
  await expect(page.getByRole('link', { name: 'Лента', exact: true })).toBeVisible()
  const restored = await (await page.request.get('/api/feed')).json()
  expect('/p/' + before.items[0].id).toBe(new URL(url).pathname)
  expect(restored.items[0]).toMatchObject({
    id: before.items[0].id,
    createdAt: before.items[0].createdAt,
    caption: 'Исправленное описание',
    hideLikes: true,
    commentsDisabled: true,
  })
  await page.goto('/archive')
  await expect(page.getByText('В архиве пока нет публикаций.')).toBeVisible()
  await page.goto(url)
  await menu.click()
  await page.getByRole(action, { name: 'Архивировать' }).click()
  await tile.click()
  await menu.click()
  await page.getByRole(action, { name: 'Удалить', exact: true }).click()
  const confirm = page.getByRole('alertdialog')
  await confirm.getByRole('button', { name: 'Отмена' }).click()
  await page.reload()
  await expect(page.getByText('Исправленное описание', { exact: true })).toBeVisible()
  await menu.click()
  await page.getByRole(action, { name: 'Удалить', exact: true }).click()
  await expect(confirm).toBeVisible()
  await page.screenshot({ path: info.outputPath('delete.png') })
  await confirm.getByRole('button', { name: 'Удалить' }).click()
  await expect(page).toHaveURL('/archive')
  await expect(page.getByText('В архиве пока нет публикаций.')).toBeVisible()
})

for (const count of [2, 10]) {
  test(
    '[006-AC1][006-AC2] карусель из 013, видео и фото по порядку, файлов ' + count,
    async ({ page }, info) => {
      await page.goto('/create')
      const dialog = page.getByRole('dialog')
      await expect(dialog).toBeVisible()
      const buffer = await readFile(new URL('./007-video.mp4', import.meta.url))
      const image = await page.screenshot()
      const files = Array.from({ length: count }, (_, index) =>
        index % 2 === 0
          ? { name: 'clip' + index + '.mp4', mimeType: 'video/mp4', buffer }
          : { name: 'photo' + index + '.png', mimeType: 'image/png', buffer: image },
      )
      await dialog.locator('input[type=file]').setInputFiles(files)
      const preview = dialog.getByRole('group', { name: 'Файлы публикации' })
      await expect(preview.locator('video')).toHaveCount(1)
      let sources: (string | null)[] = []
      for (const [index, file] of files.entries()) {
        if (index > 0) await preview.getByRole('button', { name: 'Следующий файл' }).click()
        const tag = file.mimeType === 'video/mp4' ? 'video' : 'img'
        const media = preview.locator(':scope > div').nth(index).locator(tag)
        await expect(media).toBeInViewport()
        sources = [...sources, await media.getAttribute('src')]
      }
      await dialog.getByRole('button', { name: 'Далее' }).click()
      await dialog.getByRole('button', { name: 'Поделиться' }).click()
      await expect(page).toHaveURL(/\/p\/[^/]+$/)
      const path = new URL(page.url()).pathname.replace('/p/', '/api/posts/')
      const post = await page.request.get(path)
      expect(post.status()).toBe(200)
      const data: Post = await post.json()
      expect(data.media).toHaveLength(count)
      await page.reload()
      const list = page.getByRole('group', { name: 'Файлы публикации' })
      for (const [index, item] of data.media.entries()) {
        const number = index + 1
        const current = page.getByRole('button', {
          name: 'Файл ' + number + ' из ' + count,
          exact: true,
        })
        await current.click()
        await expect(current).toHaveAttribute('aria-current', 'true')
        const url = '/api/media/' + item.mediaId
        expect(sources[index]).toBe(url)
        const isVideo = index % 2 === 0
        expect(item.kind).toBe(isVideo ? 'VIDEO' : 'IMAGE')
        const media = list.locator('[src="' + url + '"]')
        await expect(media).toBeInViewport()
        if (isVideo) {
          await expect.poll(() => media.evaluate((el: HTMLVideoElement) => el.videoWidth)).toBe(320)
        } else {
          await expect
            .poll(() => media.evaluate((el: HTMLImageElement) => el.naturalWidth))
            .toBeGreaterThan(0)
        }
        if (index === 0) await page.screenshot({ path: info.outputPath('mixed.png') })
      }
    },
  )
}

test('[006-AC12] поиск 004 и пересылка в Direct 011 без раскрытия закрытого поста', async ({
  page,
  browser,
  baseURL,
  playwright,
}, info) => {
  const author = await playwright.request.newContext({ baseURL })
  const recipient = await browser.newContext({
    baseURL,
    viewport: page.viewportSize(),
    locale: 'ru-RU',
  })
  try {
    const username = await registerForTest(author)
    const name = await registerForTest(recipient.request)
    const file = await author.post('/api/media?purpose=POST', {
      data: await page.screenshot(),
      headers: { 'Content-Type': 'image/png' },
    })
    expect(file.status()).toBe(201)
    const mediaId = (await file.json()).mediaId
    const caption = 'Только для зрителей ' + username
    const created = await author.post('/api/posts', { data: { mediaIds: [mediaId], caption } })
    expect(created.status()).toBe(201)
    const post: Post = await created.json()
    await page.goto('/p/' + post.id)
    await page.getByRole('button', { name: 'Поделиться', exact: true }).click()
    const dialog = page.getByRole('dialog')
    const sender = await (await page.request.get('/api/auth/me')).json()
    const search = dialog.getByRole('textbox', { name: 'Поиск' })
    await search.fill(sender.username)
    await expect(dialog.getByText('Никого не найдено.')).toBeVisible()
    await search.fill(name)
    await dialog.getByRole('button', { name, exact: true }).click()
    const history = await page.request.get('/api/me/search-history')
    expect(history.status()).toBe(200)
    expect(await history.json()).toEqual([])
    await dialog.getByRole('button', { name: 'Отправить' }).click()
    await expect(dialog).toHaveCount(0)
    const chats = await recipient.request.get('/api/direct')
    expect(chats.status()).toBe(200)
    const { items } = await chats.json()
    expect(items).toHaveLength(1)
    const path = '/direct/' + items[0].id
    const messages = await recipient.request.get('/api' + path + '/messages')
    expect(messages.status()).toBe(200)
    expect((await messages.json()).items).toMatchObject([{ postId: post.id }])
    const tab = await recipient.newPage()
    await tab.goto(path)
    const card = tab.getByRole('link', { name: 'Публикация ' + username })
    await expect(card).toHaveAttribute('href', '/p/' + post.id)
    await expect(card.getByText(caption)).toBeVisible()
    await expect(card.locator('img')).toHaveAttribute('src', '/api/media/' + mediaId)
    await tab.screenshot({ path: info.outputPath('direct-post.png') })
    const settings = await (await author.get('/api/me/profile')).json()
    const privacy = await author.patch('/api/me/profile', {
      data: { ...settings, isPrivate: true },
    })
    expect(privacy.status()).toBe(204)
    await tab.reload()
    await expect(tab.getByText('Публикация недоступна.', { exact: true })).toBeVisible()
    await expect(card).toHaveCount(0)
    await expect(tab.getByText(username, { exact: true })).toHaveCount(0)
    await expect(tab.getByText(caption)).toHaveCount(0)
    await expect(tab.locator('img[src="/api/media/' + mediaId + '"]')).toHaveCount(0)
    expect((await recipient.request.get('/api/posts/' + post.id)).status()).toBe(404)
    expect((await recipient.request.get('/api/media/' + mediaId)).status()).toBe(404)
    await tab.screenshot({ path: info.outputPath('direct-private.png') })
  } finally {
    await recipient.close()
    await author.dispose()
  }
})
