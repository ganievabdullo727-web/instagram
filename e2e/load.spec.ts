import { expect, test, type APIResponse, type BrowserContext } from '@playwright/test'
import type { CurrentUser } from '@instagram/shared'
import { registerForTest } from './session.js'

async function responseStatus(request: Promise<APIResponse>) {
  try {
    return (await request).status()
  } catch {
    return 'NETWORK_ERROR'
  }
}

test('[005-AC7] [005-AC8] T7: десять сеансов одновременно запрашивают ленту, одна пара начинает Direct', async ({
  browser,
  baseURL,
}) => {
  test.skip(
    process.env.DELIVERY_T7 !== '1',
    'Проверка T7 предназначена для отдельной тестовой базы',
  )
  test.setTimeout(60_000)

  const contexts: BrowserContext[] = []
  const accounts: CurrentUser[] = []

  try {
    for (let index = 0; index < 10; index += 1) {
      const context = await browser.newContext({ baseURL })
      contexts.push(context)
      const username = await registerForTest(context.request)
      const session = await context.request.get('/api/auth/me')
      expect(session.status(), 'Сеанс ' + (index + 1)).toBe(200)
      const account = (await session.json()) as CurrentUser
      expect(account).toMatchObject({ id: expect.any(String), username })
      accounts.push(account)
    }
    expect(new Set(accounts.map((account) => account.id)).size).toBe(10)

    // Все запросы запущены до ожидания первого ответа.
    const feeds = contexts.map((context) => responseStatus(context.request.get('/api/feed')))
    const direct = responseStatus(
      contexts[0].request.post('/api/direct', { data: { userId: accounts[1].id } }),
    )

    const feedStatuses: (number | string)[] = []
    for (const feed of feeds) {
      feedStatuses.push(await feed)
    }

    expect({ feed: feedStatuses, direct: await direct }).toEqual({
      feed: [200, 200, 200, 200, 200, 200, 200, 200, 200, 200],
      direct: 201,
    })
  } finally {
    for (const context of contexts) {
      await context.close()
    }
  }
})
