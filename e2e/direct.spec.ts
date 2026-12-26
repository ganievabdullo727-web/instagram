import { expect, test, type Browser, type Page } from '@playwright/test'
import { registerForTest } from './session.js'

// Голос и снимки идут с искусственных микрофона и камеры браузера. Последние два параметра передают
// кадры без памяти видеокарты: с ней служба камеры Edge падает примерно в трети запусков.
test.use({
  locale: 'ru-RU',
  launchOptions: {
    args: [
      '--use-fake-device-for-media-stream',
      '--use-fake-ui-for-media-stream',
      '--disable-video-capture-use-gpu-memory-buffer',
      '--disable-features=VideoCaptureUseGpuMemoryBuffer,MediaFoundationD3D11VideoCapture',
    ],
  },
})

const png = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
)

async function openPerson(browser: Browser, like: Page, baseURL?: string) {
  const context = await browser.newContext({
    baseURL,
    viewport: like.viewportSize(),
    locale: 'ru-RU',
  })
  const page = await context.newPage()
  return { page, username: await registerForTest(page.request) }
}

async function getProfileId(page: Page, username: string) {
  return (await (await page.request.get('/api/profiles/' + username)).json()).id as string
}

async function openChat(page: Page, username: string) {
  const userId = await getProfileId(page, username)
  const response = await page.request.post('/api/direct', { data: { userId } })
  expect(response.status()).toBe(201)
  return '/direct/' + (await response.json()).id
}

async function write(page: Page, text: string) {
  const button = page.getByRole('button', { name: 'Отправить', exact: true })
  // Сразу после перезагрузки страница ещё не слушает ввод, поэтому заполнение повторяется.
  await expect(async () => {
    await page.getByRole('textbox', { name: 'Сообщение' }).fill('')
    await page.getByRole('textbox', { name: 'Сообщение' }).fill(text)
    await expect(button).toBeVisible({ timeout: 1000 })
  }).toPass({ timeout: 10_000 })
  await button.click()
}

test('[011-AC1] [011-AC10] [011-AC11] [011-AC14] [011-AC15] переписка в двух окнах', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const owner = await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  try {
    // Новый диалог открывается через окно выбора из подписок.
    await page.request.put('/api/follows/' + (await getProfileId(page, username)))
    await page.goto('/direct')
    await page.getByRole('button', { name: 'Новое сообщение' }).click()
    await page.getByText(username).first().click()
    await page.getByRole('button', { name: 'Чат', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Чат ' + username })).toBeVisible()
    const chat = new URL(page.url()).pathname
    await friend.goto(chat)
    await expect(friend.getByRole('heading', { name: 'Чат ' + owner })).toBeVisible()
    // На компьютере боковое меню не закрывает список диалогов.
    const menu = page.getByRole('complementary')
    if (await menu.isVisible()) {
      const menuBox = await menu.boundingBox()
      const listBox = await page.getByRole('region', { name: 'Диалоги' }).boundingBox()
      expect(listBox!.x).toBeGreaterThanOrEqual(menuBox!.x + menuBox!.width - 1)
    }

    await write(page, 'Привет!')
    const hello = friend.getByRole('article').filter({ hasText: 'Привет!' })
    await expect(hello).toBeVisible({ timeout: 5000 })
    await expect(page.getByText('Просмотрено')).toBeVisible({ timeout: 5000 })

    await page.getByRole('button', { name: 'Эмодзи' }).click()
    await page.getByRole('menuitem', { name: 'Вставить 🔥' }).click()
    await page.getByRole('button', { name: 'Отправить', exact: true }).click()
    await expect(friend.getByRole('article').filter({ hasText: '🔥' })).toBeVisible({
      timeout: 5000,
    })

    await page
      .getByLabel('Фото для сообщения')
      .setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png })
    const photo = friend.getByRole('img', { name: 'Фото, открыть' })
    await expect(photo).toBeVisible({ timeout: 5000 })
    await expect.poll(() => photo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(1)

    await page.getByRole('button', { name: 'Записать голосовое сообщение' }).click()
    await expect(page.getByText('Идёт запись, до 1 минуты…')).toBeVisible()
    await page.waitForTimeout(1500)
    await page.getByRole('button', { name: 'Отправить запись' }).click()
    const voice = friend.locator('audio')
    await expect(voice).toHaveCount(1, { timeout: 5000 })
    await voice.evaluate(async (el: HTMLAudioElement) => {
      el.muted = true
      await el.play()
    })
    await expect
      .poll(() => voice.evaluate((el: HTMLAudioElement) => el.currentTime))
      .toBeGreaterThan(0)

    // Реакция стоит у выбранного сообщения, соседние не меняются.
    await hello.hover()
    await hello.getByRole('button', { name: 'Действия с сообщением' }).click()
    await friend.getByRole('menuitem', { name: 'Реакция ❤️' }).click()
    const mine = page.getByRole('article').filter({ hasText: 'Привет!' })
    await expect(mine.getByLabel('Реакции: ❤️')).toBeVisible({ timeout: 5000 })
    await expect(page.getByLabel(/^Реакции/)).toHaveCount(1)
    await expect(friend.getByLabel(/^Реакции/)).toHaveCount(1)

    // Отмена видна обоим и сохраняется после перезагрузки.
    await mine.hover()
    await mine.getByRole('button', { name: 'Действия с сообщением' }).click()
    await page.getByRole('menuitem', { name: 'Отменить отправку' }).click()
    await page.getByRole('button', { name: 'Отменить отправку' }).click()
    await expect(friend.getByRole('article')).toHaveCount(3, { timeout: 5000 })
    await expect(page.getByRole('article')).toHaveCount(3)
    await friend.reload()
    await expect(friend.getByRole('article')).toHaveCount(3)
    await expect(friend.getByRole('article').filter({ hasText: 'Привет!' })).toHaveCount(0)
    for (const el of [page, friend]) {
      const width = await el.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(width).toBeLessThanOrEqual(0)
    }
  } finally {
    await friend.context().close()
  }
})

test('[011-AC12] [011-AC16] присутствие и «печатает…»', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000)
  await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  try {
    const chat = await openChat(page, username)
    await page.goto(chat)
    await expect(page.getByRole('heading', { name: 'Чат ' + username })).toBeVisible()
    const online = page.getByText(username + ' · В сети')
    await expect(online).toHaveCount(0)

    await friend.goto(chat)
    await expect(online).toBeVisible({ timeout: 5000 })
    const second = await friend.context().newPage()
    await second.goto(chat)
    await expect(second.getByRole('textbox', { name: 'Сообщение' })).toBeVisible()
    await second.close()
    // Вкладка закрыта сразу после подключения: сервер всё равно должен узнать об этом.
    const quick = await friend.context().newPage()
    const connected = quick.waitForEvent('websocket')
    await quick.goto(chat)
    await connected
    await quick.close()
    await page.waitForTimeout(1000)
    await expect(online).toBeVisible()

    await friend.getByRole('textbox', { name: 'Сообщение' }).pressSequentially('Пишу')
    const typing = page.getByText(username + ' печатает…')
    await expect(typing).toBeVisible({ timeout: 3000 })
    await expect(friend.getByText(/печатает…/)).toHaveCount(0)
    await expect(typing).toHaveCount(0, { timeout: 5000 })

    await friend.goto('about:blank')
    await expect(online).toHaveCount(0, { timeout: 5000 })
  } finally {
    await friend.context().close()
  }
})

test('[011-AC13] [011-AC17] непрочитанные диалоги считаются отдельно от уведомлений', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const owner = await registerForTest(page.request)
  const first = await openPerson(browser, page, baseURL)
  const second = await openPerson(browser, page, baseURL)
  try {
    const chat = await openChat(first.page, owner)
    const other = await openChat(second.page, owner)
    await page.goto('/direct')
    await expect(
      page
        .getByText('Пока нет сообщений.')
        .or(page.getByLabel('Диалоги').getByRole('link', { name: 'Demo' }).first()),
    ).toBeVisible()
    for (const [author, path, text] of [
      [first.page, chat, 'Раз'],
      [first.page, chat, 'Два'],
      [second.page, other, 'Три'],
    ] as const) {
      const response = await author.request.post('/api' + path + '/messages', { data: { text } })
      expect(response.status()).toBe(201)
    }
    const unread = page.getByLabel(/^Непрочитанных сообщений/)
    await expect(unread).toHaveCount(2, { timeout: 5000 })
    const count = async () => (await (await page.request.get('/api/direct')).json()).unreadCount
    expect(await count()).toBe(2)
    await first.page.goto(chat)
    await expect(first.page.getByText('Два').last()).toBeVisible()
    await expect(first.page.getByText('Просмотрено')).toHaveCount(0)

    await page.goto(chat)
    await expect(first.page.getByText('Просмотрено')).toBeVisible({ timeout: 5000 })
    await expect.poll(count).toBe(1)
    const notifications = await (await page.request.get('/api/notifications')).json()
    expect(notifications.unreadCount).toBe(0)
  } finally {
    await first.page.context().close()
    await second.page.context().close()
  }
})

test('[011-AC3] [011-AC7] [011-AC9] отписка закрывает ввод обоим, история остаётся', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000)
  const owner = await registerForTest(page.request)
  const reader = await openPerson(browser, page, baseURL)
  const stranger = await openPerson(browser, page, baseURL)
  const setPrivate = async (isPrivate: boolean) => {
    const settings = await (await page.request.get('/api/me/profile')).json()
    const response = await page.request.patch('/api/me/profile', {
      data: { ...settings, isPrivate },
    })
    expect(response.status()).toBe(204)
  }
  try {
    const ownerId = await getProfileId(reader.page, owner)
    await reader.page.request.put('/api/follows/' + ownerId)
    await setPrivate(true)
    const chat = await openChat(reader.page, owner)
    await reader.page.goto(chat)
    await write(reader.page, 'До отписки')
    await expect(reader.page.getByRole('article')).toHaveCount(1)
    // Чат дочитывает право писать после отправки. Отписка должна случиться позже.
    await reader.page.waitForLoadState('networkidle')
    expect((await reader.page.request.delete('/api/follows/' + ownerId)).status()).toBe(204)

    // Сервер отказывает даже из сеанса, в котором чат открыли до отписки.
    const denied = await reader.page.request.post('/api' + chat + '/messages', {
      data: { text: 'После отписки' },
    })
    expect(denied.status()).toBe(403)
    const blocked = 'Вы не можете отправлять сообщения в этом чате.'
    await reader.page.reload()
    await expect(reader.page.getByText(blocked)).toBeVisible()
    await expect(reader.page.getByRole('textbox', { name: 'Сообщение' })).toHaveCount(0)
    await page.goto(chat)
    await expect(page.getByText(blocked)).toBeVisible()
    await expect(page.getByRole('article').filter({ hasText: 'До отписки' })).toBeVisible()

    await setPrivate(false)
    await reader.page.reload()
    await write(reader.page, 'Снова можно')
    await expect(reader.page.getByRole('article')).toHaveCount(2)

    await stranger.page.goto(chat)
    await expect(stranger.page.getByText('До отписки')).toHaveCount(0)
    await expect(stranger.page.getByRole('textbox', { name: 'Сообщение' })).toHaveCount(0)
  } finally {
    await reader.page.context().close()
    await stranger.page.context().close()
  }
})

test('[011] заметка появляется у друга сразу и ведёт в чат', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000)
  const owner = await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  try {
    await page.request.put('/api/follows/' + (await getProfileId(page, username)))
    await friend.request.put('/api/follows/' + (await getProfileId(friend, owner)))
    await friend.goto('/direct')
    await friend.waitForLoadState('networkidle')
    await expect(friend.getByRole('button', { name: /^Заметка от/ })).toHaveCount(0)

    await page.goto('/direct')
    await page.getByRole('button', { name: 'Добавить заметку' }).click()
    await page.getByRole('textbox', { name: 'Текст заметки' }).fill('Утро в горах 🏔️')
    await page.getByRole('button', { name: 'Поделиться' }).click()
    await expect(page.getByRole('button', { name: 'Изменить заметку' })).toContainText('Утро')
    const note = friend.getByRole('button', { name: /^Заметка от/ })
    await expect(note).toContainText('Утро в горах 🏔️', { timeout: 5000 })
    for (const el of [page, friend]) {
      const width = await el.evaluate(() => document.documentElement.scrollWidth - innerWidth)
      expect(width).toBeLessThanOrEqual(0)
    }
    await note.click()
    await friend.getByRole('button', { name: 'Ответить в чате' }).click()
    await expect(friend.getByRole('heading', { name: 'Чат ' + owner })).toBeVisible()

    await friend.goto('/direct')
    await expect(note).toBeVisible()
    await page.getByRole('button', { name: 'Изменить заметку' }).click()
    await page.getByRole('button', { name: 'Удалить заметку' }).click()
    await expect(page.getByRole('button', { name: 'Добавить заметку' })).toBeVisible()
    await expect(note).toHaveCount(0, { timeout: 5000 })
  } finally {
    await friend.context().close()
  }
})

test('[011] снимок с эффектом открывается один раз', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000)
  await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  try {
    const chat = await openChat(page, username)
    await friend.goto(chat)
    await page.goto(chat)
    // Подсказка помещается в поле целиком и в одну строку.
    const field = page.getByRole('textbox', { name: 'Сообщение' })
    const space = await field.evaluate((el: HTMLTextAreaElement) => {
      const style = getComputedStyle(el)
      const picture = document.createElement('canvas').getContext('2d')!
      picture.font = style.font
      const padding = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight)
      return el.clientWidth - padding - picture.measureText(el.placeholder).width
    })
    expect(space).toBeGreaterThanOrEqual(0)
    await page.getByRole('button', { name: 'Моментальный снимок' }).last().click()
    const camera = page.getByRole('dialog')
    await expect(camera.getByText('Отправка сообщения ' + username)).toBeVisible()
    const shoot = camera.getByRole('button', { name: 'Сделать снимок' })
    await expect(shoot).toBeEnabled({ timeout: 10_000 })
    // Кадр с эффектом отличается от исходного: чёрно-белый не содержит цвета.
    const getColor = () =>
      camera.locator('canvas').evaluate((el: HTMLCanvasElement) => {
        const { data } = el.getContext('2d')!.getImageData(200, 200, 200, 200)
        let color = 0
        for (let index = 0; index < data.length; index += 4) {
          color = Math.max(color, Math.abs(data[index] - data[index + 1]))
        }
        return color
      })
    await expect.poll(getColor).toBeGreaterThan(30)
    await camera.getByRole('button', { name: 'Эффект Чёрно-белый' }).click()
    await expect.poll(getColor).toBeLessThan(5)
    await camera.getByRole('button', { name: 'Текст', exact: true }).click()
    await camera.getByRole('textbox', { name: 'Текст на снимке' }).fill('Привет!')
    await shoot.click()
    await camera.getByRole('button', { name: 'Отправить снимок' }).click()
    await expect(camera).toHaveCount(0)
    await expect(page.getByText('Снимок отправлен')).toBeVisible()

    await friend.getByRole('button', { name: 'Открыть снимок' }).click({ timeout: 5000 })
    const photo = friend.getByRole('img', { name: 'Моментальный снимок' })
    await expect.poll(() => photo.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBe(720)
    await expect(page.getByText('Снимок открыт')).toBeVisible({ timeout: 5000 })
    await friend.reload()
    await expect(friend.getByText('Снимок открыт')).toBeVisible()
    await expect(friend.getByRole('button', { name: 'Открыть снимок' })).toHaveCount(0)

    // «Оставить в чате» отправляет обычное фото. Коллаж собирается из четырёх кадров.
    await page.getByRole('button', { name: 'Моментальный снимок' }).last().click()
    await camera.getByRole('button', { name: 'Коллаж' }).click()
    await expect(shoot).toBeEnabled({ timeout: 10_000 })
    for (const number of [1, 2, 3, 4]) {
      await expect(camera.getByText(`Снимок ${number} из 4`)).toBeVisible()
      await shoot.click()
    }
    await camera.getByRole('button', { name: 'Показать один раз' }).click()
    await camera.getByRole('button', { name: 'Отправить снимок' }).click()
    await expect(friend.getByRole('img', { name: 'Фото, открыть' })).toBeVisible({ timeout: 5000 })
  } finally {
    await friend.context().close()
  }
})

// Телефон открыл сайт без HTTPS: браузер не даёт камеру. В Safari у canvas ещё и нет цветовых фильтров.
test('[011] снимок камерой телефона, когда камеры в браузере нет', async ({
  page,
  browser,
  baseURL,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'mediaDevices', { value: undefined })
    delete (CanvasRenderingContext2D.prototype as Partial<CanvasRenderingContext2D>).filter
  })
  await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  try {
    const chat = await openChat(page, username)
    await friend.goto(chat)
    await page.goto(chat)
    // Красный кадр вместо фото с камеры телефона.
    const photo = await page.evaluate(() => {
      const canvas = document.createElement('canvas')
      canvas.width = 300
      canvas.height = 400
      const picture = canvas.getContext('2d')!
      picture.fillStyle = 'rgb(200, 40, 40)'
      picture.fillRect(0, 0, 300, 400)
      return canvas.toDataURL('image/png').split(',')[1]
    })
    await page.getByRole('button', { name: 'Моментальный снимок' }).last().click()
    const camera = page.getByRole('dialog')
    await expect(camera.getByRole('alert')).toContainText('откроется камера телефона')
    const chooser = page.waitForEvent('filechooser')
    await camera.getByRole('button', { name: 'Сделать снимок' }).click()
    const input = await chooser
    expect(await input.element().getAttribute('capture')).toBe('user')
    await input.setFiles({
      name: 'photo.png',
      mimeType: 'image/png',
      buffer: Buffer.from(photo, 'base64'),
    })
    await expect(camera.getByRole('alert')).toHaveCount(0)
    const getPixel = () =>
      camera
        .locator('canvas')
        .evaluate((el: HTMLCanvasElement) => [
          ...el.getContext('2d')!.getImageData(300, 300, 1, 1).data.slice(0, 3),
        ])
    await expect.poll(getPixel).toEqual([200, 40, 40])
    await camera.getByRole('button', { name: 'Эффект Чёрно-белый' }).click()
    await expect.poll(async () => new Set(await getPixel()).size).toBe(1)
    await camera.getByRole('button', { name: 'Отправить снимок' }).click()
    await expect(camera).toHaveCount(0)
    await expect(friend.getByRole('button', { name: 'Открыть снимок' })).toBeVisible()
  } finally {
    await friend.context().close()
  }
})

test('[011] видеозвонок и аудиозвонок в двух окнах', async ({ page, browser, baseURL }) => {
  test.setTimeout(90_000)
  await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  const isPlaying = (video: ReturnType<Page['getByLabel']>) =>
    video.evaluate((el: HTMLVideoElement) => el.videoWidth > 2 && el.currentTime > 0)
  try {
    const chat = await openChat(page, username)
    await friend.goto('/notifications')
    await friend.waitForLoadState('networkidle')
    await page.goto(chat)
    await expect(page.getByText('В сети')).toBeVisible({ timeout: 10_000 })
    const mine = page.getByRole('dialog')
    const theirs = friend.getByRole('dialog')

    // Входящий виден на любой странице. Отказ сразу закрывает окно звонящего.
    await page.getByRole('button', { name: 'Видеозвонок' }).click()
    await expect(theirs.getByText('Входящий видеозвонок')).toBeVisible({ timeout: 10_000 })
    await theirs.getByRole('button', { name: 'Отклонить' }).click()
    await expect(page.getByText('Собеседник отклонил звонок.')).toBeVisible()
    await expect(mine).toHaveCount(0)

    // Видео идёт в обе стороны.
    await page.getByRole('button', { name: 'Видеозвонок' }).click()
    await theirs.getByRole('button', { name: 'Принять звонок' }).click({ timeout: 10_000 })
    for (const window of [mine, theirs]) {
      await expect(window.getByText(/^\d+:\d\d$/)).toBeVisible({ timeout: 15_000 })
      await expect.poll(() => isPlaying(window.getByLabel('Видео собеседника'))).toBe(true)
    }
    await mine.getByRole('button', { name: 'Выключить микрофон' }).click()
    await mine.getByRole('button', { name: 'Выключить камеру' }).click()
    await expect(mine.getByRole('button', { name: 'Включить камеру' })).toBeVisible()
    await theirs.getByRole('button', { name: 'Завершить звонок' }).click()
    await expect(mine).toHaveCount(0)
    await expect(theirs).toHaveCount(0)

    // В аудиозвонке видео нет, а звук приходит.
    await page.getByRole('button', { name: 'Аудиозвонок' }).click()
    await expect(theirs.getByText('Входящий аудиозвонок')).toBeVisible({ timeout: 10_000 })
    await theirs.getByRole('button', { name: 'Принять звонок' }).click()
    await expect(mine.getByText(/^\d+:\d\d$/)).toBeVisible({ timeout: 15_000 })
    const sound = mine.getByLabel('Видео собеседника')
    await expect
      .poll(() =>
        sound.evaluate((el: HTMLVideoElement) => {
          const stream = el.srcObject as MediaStream | null
          return [stream?.getAudioTracks().length, stream?.getVideoTracks().length, el.paused]
        }),
      )
      .toEqual([1, 0, false])

    // Собеседник закрыл вкладку: звонок заканчивается.
    await friend.close()
    await expect(mine).toHaveCount(0, { timeout: 15_000 })
  } finally {
    await friend.context().close()
  }
})

test('[011] музыка и упоминание в заметке', async ({ page, browser, baseURL }) => {
  test.setTimeout(60_000)
  const owner = await registerForTest(page.request)
  const { page: friend, username } = await openPerson(browser, page, baseURL)
  try {
    await page.request.put('/api/follows/' + (await getProfileId(page, username)))
    await friend.request.put('/api/follows/' + (await getProfileId(friend, owner)))
    await friend.goto('/direct')
    await friend.waitForLoadState('networkidle')
    await page.goto('/direct')
    await page.getByRole('button', { name: 'Добавить заметку' }).click()
    await page
      .getByRole('textbox', { name: 'Текст заметки' })
      .fill('Слушаем с @' + username.slice(0, 5))
    await page.getByRole('list', { name: 'Кого упомянуть' }).getByRole('button').click()
    await expect(page.getByRole('textbox')).toHaveValue(`Слушаем с @${username} `)
    await page.getByRole('button', { name: 'Музыка' }).click()
    await page.getByRole('button', { name: 'Слушать Неон' }).click()
    await page.getByRole('button', { name: 'Остановить Неон' }).click()
    await page.getByRole('button', { name: /^Неон/ }).last().click()
    await page.getByRole('button', { name: 'Поделиться' }).click()
    await expect(friend.getByText(owner + ' упомянул(-а) вас в заметке')).toBeVisible({
      timeout: 5000,
    })
    await friend.getByRole('button', { name: /^Заметка от/ }).click()
    await expect(friend.getByRole('button', { name: 'Остановить Неон' })).toBeVisible()
    await expect(friend.getByRole('link', { name: '@' + username })).toHaveAttribute(
      'href',
      '/profile/' + username,
    )
  } finally {
    await friend.context().close()
  }
})
