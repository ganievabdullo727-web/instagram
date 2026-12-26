import { randomUUID } from 'node:crypto'
import { expect, test, type BrowserContext } from '@playwright/test'
import { registerForTest } from './session.js'

const photo = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEElEQVQImWNIrj0DRwzEcQCxQhrBFGeZTQAAAABJRU5ErkJggg==',
  'base64',
)

function verifyLoad(
  expected: string[][],
  result: { feeds: string[][]; delivered: boolean[]; errors: string[] },
) {
  expect(result.feeds).toEqual(expected)
  expect(result.delivered).toEqual([true, true])
  expect(result.errors).toEqual([])
}

test('[005-AC8] T8: каждый сбой отдельно проваливает проверку нагрузки', () => {
  const expected = [['public'], ['private', 'public']]
  const valid = { feeds: expected, delivered: [true, true], errors: [] }
  expect(() => verifyLoad(expected, valid)).not.toThrow()
  expect(() => verifyLoad(expected, { ...valid, feeds: [[], expected[1]] })).toThrow()
  expect(() => verifyLoad(expected, { ...valid, feeds: [expected[1], expected[1]] })).toThrow()
  expect(() => verifyLoad(expected, { ...valid, delivered: [true, false] })).toThrow()
  expect(() => verifyLoad(expected, { ...valid, errors: ['HTTP 500 /api/feed'] })).toThrow()
})

test('[005-AC7][005-AC8] T7: десять сеансов, точная лента и двусторонний Direct', async ({
  browser,
  baseURL,
}) => {
  test.skip(process.env.DELIVERY_T7 !== '1', 'Нужна отдельная, пустая тестовая база')
  test.setTimeout(120_000)
  const contexts: BrowserContext[] = []
  const ids: string[] = []
  const names: string[] = []
  const posts: string[] = []

  async function publish(index: number) {
    const request = contexts[index].request
    const upload = await request.post('/api/media?purpose=POST', {
      data: photo,
      headers: { 'Content-Type': 'image/png' },
    })
    expect(upload.status()).toBe(201)
    const { mediaId } = await upload.json()
    const response = await request.post('/api/posts', {
      data: { mediaIds: [mediaId], caption: 'T7 · ' + randomUUID() },
    })
    expect(response.status()).toBe(201)
    return (await response.json()).id as string
  }

  try {
    for (let index = 0; index < 10; index++) {
      const context = await browser.newContext({ baseURL, locale: 'ru-RU' })
      contexts.push(context)
      names.push(await registerForTest(context.request))
      const session = await context.request.get('/api/auth/me')
      expect(session.status()).toBe(200)
      const account = await session.json()
      expect(account.username).toBe(names[index])
      ids.push(account.id)
    }
    expect(new Set(ids).size).toBe(10)
    const profile = await contexts[2].request.get('/api/me/profile')
    expect(profile.ok()).toBe(true)
    expect(
      (
        await contexts[2].request.patch('/api/me/profile', {
          data: { ...(await profile.json()), isPrivate: true },
        })
      ).status(),
    ).toBe(204)
    const request = await contexts[3].request.put('/api/follows/' + ids[2])
    expect(request.ok()).toBe(true)
    expect((await contexts[4].request.put('/api/follows/' + ids[2])).ok()).toBe(true)
    const pending = await contexts[2].request.get('/api/follow-requests')
    expect(pending.ok()).toBe(true)
    const accepted = (await pending.json()).items.find(
      (item: { follower?: { id: string }; user?: { id: string } }) =>
        (item.follower ?? item.user)?.id === ids[3],
    )
    expect(accepted).toBeDefined()
    expect((await contexts[2].request.put('/api/follow-requests/' + accepted.id)).ok()).toBe(true)

    for (let index = 0; index < 10; index++) posts.push(await publish(index))
    const archive = await publish(0)
    const removed = await publish(1)
    expect((await contexts[0].request.put('/api/posts/' + archive + '/archive')).status()).toBe(204)
    expect((await contexts[1].request.delete('/api/posts/' + removed)).status()).toBe(204)
    const expected = ids.map((_, index) =>
      posts.filter((_, owner) => owner !== 2 || index === 2 || index === 3).sort(),
    )

    const opening = await contexts[0].request.post('/api/direct', { data: { userId: ids[1] } })
    expect(opening.status()).toBe(201)
    const { id: chatId } = await opening.json()
    const chatPath = '/direct/' + chatId
    const audit: string[] = []
    const cancelled: string[] = []
    const pages = await Promise.all(contexts.map((context) => context.newPage()))
    const chats = await Promise.all(contexts.slice(0, 2).map((context) => context.newPage()))
    for (const [index, page] of [...pages, ...chats].entries()) {
      page.on('response', (response) => {
        if (response.status() >= 400)
          audit.push(index + ' HTTP ' + response.status() + ' ' + new URL(response.url()).pathname)
      })
      page.on('requestfailed', (request) => {
        const failure = request.failure()?.errorText
        const event = index + ' ' + failure + ' ' + new URL(request.url()).pathname
        if (failure === 'net::ERR_ABORTED') cancelled.push(event)
        else audit.push(event)
      })
    }

    await Promise.all(chats.map((chat) => chat.goto(chatPath)))
    await Promise.all(
      chats.map((chat, index) =>
        expect(chat.getByRole('heading', { name: 'Чат ' + names[1 - index] })).toBeVisible(),
      ),
    )
    const texts = ids.slice(0, 2).map(() => 'T7 · ' + randomUUID())
    await Promise.all(
      chats.map((chat, index) =>
        chat.getByRole('textbox', { name: 'Сообщение', exact: true }).fill(texts[index]),
      ),
    )

    const started = new Date().toISOString()
    const feeds = pages.map((page) => page.goto('/'))
    const payloads = contexts.map((context) => context.request.get('/api/feed'))
    const sent = chats.map((chat) =>
      chat.getByRole('button', { name: 'Отправить', exact: true }).click(),
    )
    await Promise.all(sent)
    for (const [index, response] of (await Promise.all(feeds)).entries())
      expect(response?.status(), 'Лента сеанса ' + (index + 1)).toBe(200)

    const actual = await Promise.all(
      (await Promise.all(payloads)).map(async (response) => {
        expect(response.status()).toBe(200)
        const payload = await response.json()
        expect(payload.nextCursor).toBeNull()
        return payload.items.map((item: { id: string }) => item.id).sort()
      }),
    )
    for (const [index, page] of pages.entries()) {
      await expect
        .poll(() =>
          page
            .getByRole('link', { name: 'Открыть пост', exact: true })
            .evaluateAll((links) =>
              links.map((link) => link.getAttribute('href')?.replace('/p/', '')).sort(),
            ),
        )
        .toEqual(expected[index])
    }
    const delivered = await Promise.all(
      chats.map(async (chat, index) => {
        const incoming = chat
          .getByRole('region', { name: 'Чат', exact: true })
          .getByText(texts[1 - index], { exact: true })
        await expect(incoming).toBeVisible()
        return incoming.isVisible()
      }),
    )
    await Promise.all(
      contexts.slice(2).map(async (context) => {
        expect((await context.request.get('/api/direct/' + chatId + '/messages')).status()).toBe(
          404,
        )
      }),
    )
    console.log(
      JSON.stringify({
        started,
        ended: new Date().toISOString(),
        expected,
        actual,
        audit,
        cancelled,
        liveDelivery: delivered.filter(Boolean).length,
        deniedHistories: 8,
      }),
    )
    verifyLoad(expected, { feeds: actual, delivered, errors: audit })
  } finally {
    await Promise.allSettled(
      posts.map((id, index) => contexts[index].request.delete('/api/posts/' + id)),
    )
    await Promise.all(contexts.map((context) => context.close()))
  }
})
