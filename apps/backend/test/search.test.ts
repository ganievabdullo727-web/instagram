import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'

const prefix = 'search' + randomUUID().replaceAll('-', '').slice(0, 10)
const exactUsername = prefix + '_target'
const privateUsername = prefix + '_closed'
const privateName = 'Закрытый профиль ' + prefix + ' \\ команда'
const viewer = request.agent(app)

async function account(suffix: string) {
  const agent = request.agent(app)
  const username = prefix + '_' + suffix
  const { body } = await agent
    .post('/api/auth/register')
    .send({
      username,
      email: username + '@example.test',
      fullName: 'Тест истории',
      password: randomUUID(),
    })
    .expect(201)
  return { agent, id: body.id as string }
}

beforeAll(async () => {
  const username = prefix + '_viewer'
  await viewer
    .post('/api/auth/register')
    .send({
      username,
      email: username + '@example.test',
      fullName: 'Зритель',
      password: randomUUID(),
    })
    .expect(201)
  await prisma.user.createMany({
    data: Array.from({ length: 22 }, (_, index) => {
      const username = prefix + '_' + String(index).padStart(2, '0')
      return {
        username,
        email: username + '@example.test',
        fullName: exactUsername,
        passwordHash: 'fixture',
      }
    }),
  })
  await prisma.user.create({
    data: {
      username: exactUsername,
      email: exactUsername + '@example.test',
      fullName: 'Точное совпадение',
      passwordHash: 'fixture',
    },
  })
  await prisma.user.create({
    data: {
      username: privateUsername,
      email: privateUsername + '@example.test',
      fullName: privateName,
      passwordHash: 'fixture',
      isPrivate: true,
      bio: 'Биография для проверки',
      website: 'https://example.test/',
    },
  })
})

afterAll(async () => {
  try {
    await prisma.user.deleteMany({ where: { username: { startsWith: prefix } } })
  } finally {
    await prisma.$disconnect()
  }
})

// 004 · Dev 1 · Abdullo. Строки взяты из changes/004-search/plan.md.
// Берите одну: замените it.todo на it, увидьте падение, потом пишите логику.
describe('004 search', () => {
  it('[004-AC1] точный username стоит первым, даже если других совпадений больше 20', async () => {
    const query = { q: ' ' + exactUsername.toUpperCase() + ' ' }
    await request(app).get('/api/search/users').query(query).expect(401)
    const { body } = await viewer.get('/api/search/users').query(query).expect(200)
    expect(body).toHaveLength(20)
    expect(body[0]).toEqual({
      id: expect.any(String),
      username: exactUsername,
      fullName: 'Точное совпадение',
      avatarId: null,
    })
  })

  it('[004-AC2] имя закрытого профиля возвращает только карточку', async () => {
    const { body } = await viewer
      .get('/api/search/users')
      .query({ q: privateName.toUpperCase() })
      .expect(200)
    expect(body).toEqual([
      { id: expect.any(String), username: privateUsername, fullName: privateName, avatarId: null },
    ])
    await viewer.get('/api/profiles/' + privateUsername + '/posts').expect(403)
  })

  it('[004-AC2] точное полное имя сохраняется при лимите частичных совпадений', async () => {
    const fullName = 'Точное полное имя ' + prefix
    await prisma.user.createMany({
      data: Array.from({ length: 21 }, (_, index) => {
        const username = prefix + '_aa' + index
        return {
          username,
          email: username + '@example.test',
          fullName: fullName + ' команда',
          passwordHash: 'fixture',
        }
      }),
    })
    await prisma.user.update({ where: { username: privateUsername }, data: { fullName } })
    try {
      const { body } = await viewer
        .get('/api/search/users')
        .query({ q: fullName.toUpperCase() })
        .expect(200)
      expect(body).toHaveLength(20)
      expect(body[0]).toEqual({
        id: expect.any(String),
        username: privateUsername,
        fullName,
        avatarId: null,
      })
    } finally {
      await prisma.user.update({
        where: { username: privateUsername },
        data: { fullName: privateName },
      })
    }
  })

  it('[004-AC7] запрос из другого сайта не записывает историю', async () => {
    const { agent } = await account('source')
    await agent
      .get('/api/search/users')
      .set('Sec-Fetch-Site', 'cross-site')
      .query({ q: exactUsername })
      .expect(403, { code: 'FORBIDDEN' })
    await agent.get('/api/me/search-history').expect(200, [])
  })

  it('[004-AC7] HEAD не записывает историю', async () => {
    const { agent } = await account('head')
    await agent.head('/api/search/users').query({ q: exactUsername }).expect(200)
    await agent.get('/api/me/search-history').expect(200, [])
  })

  it('[004-AC1] знак процента в запросе ищется буквально', async () => {
    const { body } = await viewer
      .get('/api/search/users')
      .query({ q: prefix + '%' })
      .expect(200)
    expect(body).toEqual([])
  })
  it('[004-AC4] живая выдача не записывает промежуточный запрос в историю', async () => {
    const { agent } = await account('preview')
    const history = '/api/me/search-history'

    const { body } = await agent
      .get('/api/search/users')
      .query({ q: exactUsername, preview: '1' })
      .expect(200)
    expect(body[0].username).toBe(exactUsername)
    await agent.get(history).expect(200, [])

    await agent.get('/api/search/users').query({ q: exactUsername }).expect(200)
    const confirmed = await agent.get(history).expect(200)
    expect(confirmed.body).toEqual([
      { id: expect.any(String), query: exactUsername, createdAt: expect.any(String) },
    ])
  })

  it('[004-AC4] два запроса сохраняются, а повтор поднимает запись без дубликата', async () => {
    const { agent } = await account('history')
    const history = '/api/me/search-history'
    const first = exactUsername
    const second = prefix + '_missing'
    await agent.get('/api/search/users').query({ q: first }).expect(200)
    await agent.get('/api/search/users').query({ q: second }).expect(200, [])

    const { body } = await agent.get(history).expect(200)
    expect(body).toEqual([
      { id: expect.any(String), query: second, createdAt: expect.any(String) },
      { id: expect.any(String), query: first, createdAt: expect.any(String) },
    ])

    await agent.get('/api/search/users').query({ q: first }).expect(200)
    const repeated = await agent.get(history).expect(200)
    expect(repeated.body).toEqual([
      { id: body[1].id, query: first, createdAt: expect.any(String) },
      { id: body[0].id, query: second, createdAt: body[0].createdAt },
    ])
  })

  it('[004-AC7] другой сеанс не читает и не меняет чужую историю', async () => {
    const owner = await account('owner')
    const stranger = await account('stranger')
    const history = '/api/me/search-history'
    await owner.agent.get('/api/search/users').query({ q: exactUsername }).expect(200)
    await owner.agent.get('/api/search/users').query({ q: privateName }).expect(200)
    const initial = await owner.agent.get(history).expect(200)
    expect(initial.body).toHaveLength(2)
    const searchId = initial.body[0].id

    await request(app).get(history).expect(401)
    await stranger.agent.get(history).expect(200, [])
    await stranger.agent
      .get(history)
      .query({ userId: owner.id })
      .expect(400, { code: 'VALIDATION' })
    await stranger.agent.delete(history + '/' + searchId).expect(404, { code: 'NOT_FOUND' })
    await stranger.agent
      .delete(history)
      .query({ userId: owner.id })
      .expect(400, { code: 'VALIDATION' })
    await stranger.agent
      .delete(history)
      .send({ userId: owner.id })
      .expect(400, { code: 'VALIDATION' })
    await owner.agent.get(history).expect(200, initial.body)
  })
  it('[004-AC5] владелец удаляет ровно одну запись, а повтор возвращает 404', async () => {
    const owner = await account('deletion')
    const history = '/api/me/search-history'
    await owner.agent.get('/api/search/users').query({ q: exactUsername }).expect(200)
    await owner.agent.get('/api/search/users').query({ q: privateName }).expect(200)
    const initial = await owner.agent.get(history).expect(200)
    expect(initial.body).toHaveLength(2)
    const path = history + '/' + initial.body[0].id

    await owner.agent.delete(path).expect(204)
    await owner.agent.get(history).expect(200, [initial.body[1]])
    await owner.agent.delete(path).expect(404, { code: 'NOT_FOUND' })
    await owner.agent.get(history).expect(200, [initial.body[1]])
  })

  it('[004-AC6] очистка удаляет только записи своего аккаунта и допускает повтор', async () => {
    const owner = await account('clear')
    const other = await account('keep')
    const history = '/api/me/search-history'
    for (const q of [exactUsername, privateName]) {
      await owner.agent.get('/api/search/users').query({ q }).expect(200)
    }
    await other.agent.get('/api/search/users').query({ q: exactUsername }).expect(200)
    const beforeClear = await owner.agent.get(history).expect(200)
    expect(beforeClear.body).toHaveLength(2)
    const otherHistory = await other.agent.get(history).expect(200)
    expect(otherHistory.body).toHaveLength(1)

    await owner.agent.delete(history).expect(204)
    await owner.agent.get(history).expect(200, [])
    await owner.agent.delete(history).expect(204)
    await owner.agent.get(history).expect(200, [])
    await other.agent.get(history).expect(200, otherHistory.body)
  })
})
