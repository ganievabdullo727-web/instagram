import request from 'supertest'
import { afterAll, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { register as createAccount } from '../src/modules/account/account.service.js'

const prefix = randomUUID().replaceAll('-', '').slice(0, 16)
function account(suffix: string) {
  const username = prefix + suffix
  return { username, email: username + '@example.test', fullName: 'Demo', password: randomUUID() }
}
const register = (input: object) => request(app).post('/api/auth/register').send(input)
const login = (login: string, password: string) =>
  request(app).post('/api/auth/login').send({ login, password })
afterAll(async () => {
  const users = await prisma.user.findMany({
    where: { username: { startsWith: prefix } },
    select: { id: true },
  })
  await prisma.loginAttempt.deleteMany({ where: { login: { in: users.map((el) => el.id) } } })
  await prisma.user.deleteMany({ where: { username: { startsWith: prefix } } })
  await prisma.$disconnect()
})
it('[001-AC1][001-AC2] регистрация требует четыре поля', async () => {
  const input = account('first')
  for (const field of Object.keys(input)) {
    const res = await register({ ...input, [field]: undefined }).expect(400)
    expect(res.body).toEqual({ code: 'VALIDATION', field })
    await login(input.email, input.password).expect(401)
  }
  expect(await prisma.user.count({ where: { email: input.email } })).toBe(0)
  const res = await register(input).expect(201)
  expect(res.body).toEqual({
    role: 'USER',
    id: expect.any(String),
    username: input.username,
    email: input.email,
    fullName: 'Demo',
    avatarId: null,
  })
  expect(res.headers['set-cookie'][0]).toContain('HttpOnly')
})
it('[001-AC3][001-AC12] уникальность без учёта регистра и гонка запросов', async () => {
  const user = account('second')
  const one = register(user).then((res) => res.status)
  const two = register(user).then((res) => res.status)
  expect([await one, await two].sort()).toEqual([201, 409])
  await register({ ...account('third'), email: user.email.toUpperCase() }).expect(409, {
    code: 'EMAIL_TAKEN',
  })
  await register({ ...account('fourth'), username: user.username.toUpperCase() }).expect(409, {
    code: 'USERNAME_TAKEN',
  })
  await login(user.username, user.password).expect(200)
})

it('[001-AC4][001-AC5][001-AC12] оба логина и отказ без cookie', async () => {
  const a = account('login')
  const { body } = await register(a).expect(201)
  for (const key of [a.email, a.username]) {
    const res = await login(key.toUpperCase(), a.password).expect(200, body)
    await request(app)
      .get('/api/auth/me')
      .set('Cookie', res.headers['set-cookie'])
      .expect(200, body)
  }
  for (const key of [a.email, prefix + 'missing']) {
    const res = await login(key, randomUUID()).expect(401, { code: 'WRONG_LOGIN' })
    expect(res.headers['set-cookie']).toBeUndefined()
  }
})
it('[001-AC7] закрытые адреса недоступны гостю', async () => {
  for (const path of [
    'profiles/demo',
    'posts/' + randomUUID(),
    'media/' + randomUUID(),
    'direct/' + randomUUID(),
  ]) {
    await request(app)
      .get('/api/' + path)
      .expect(401, { code: 'UNAUTHORIZED' })
  }
})
it('[001-AC8][001-AC9][001-AC11] текущий пароль и замена', async () => {
  const a = account('password')
  const agent = request.agent(app)
  await agent.post('/api/auth/register').send(a).expect(201)
  const change = (currentPassword: string | undefined, newPassword: string) =>
    agent.patch('/api/auth/password').send({ currentPassword, newPassword })
  const next = randomUUID()
  for (const old of [undefined, 'wrong', a.password])
    await change(old, old === a.password ? '1234567' : next).expect(400)
  await login(a.username, a.password).expect(200)
  await change(a.password, next).expect(204)
  await login(a.username, a.password).expect(401)
  await login(a.email, next).expect(200)
})
it('[001-AC10] выход завершает только текущий сеанс', async () => {
  const a = account('out')
  const first = await register(a).expect(201)
  const second = await login(a.email, a.password).expect(200)
  const cookie = first.headers['set-cookie']
  await request(app).post('/api/auth/logout').set('Cookie', cookie).expect(204)
  await request(app).get('/api/auth/me').set('Cookie', cookie).expect(401)
  await request(app).get('/api/auth/me').set('Cookie', second.headers['set-cookie']).expect(200)
})
it('[001-AC11] ограничения регистрации', async () => {
  const a = account('limits')
  for (const username of ['x'.repeat(31), 'a b', 'имя', '.', '..']) {
    await register({ ...a, username }).expect(400, { code: 'VALIDATION', field: 'username' })
  }
  await register({ ...a, password: '1234567' }).expect(400, {
    code: 'VALIDATION',
    field: 'password',
  })
  await register({ ...a, password: '12345678', username: prefix.padEnd(30, 'x') }).expect(201)
})
it('[001-AC13] десять отказов суммарно по email и username, затем 15 минут', async () => {
  const a = account('rate')
  const b = account('other')
  await register(a).expect(201)
  await register(b).expect(201)
  for (let i = 0; i < 10; i++) await login(i % 2 ? a.email : a.username, randomUUID()).expect(401)
  await login(a.username, a.password).expect(429)
  await login(b.username, b.password).expect(200)
  try {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + 901000)
    await login(a.email, a.password).expect(200)
  } finally {
    vi.useRealTimers()
  }
}, 20000)
it('[001-AC7] отклоняет запись с чужого сайта', async () => {
  await register(account('origin')).set('Origin', 'https://example.invalid').expect(403)
})
it('[001-AC7] истёкший сеанс больше не открывает аккаунт', async () => {
  const first = await register(account('expires')).expect(201)
  try {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(Date.now() + 7 * 86400000 + 1000)
    await request(app).get('/api/auth/me').set('Cookie', first.headers['set-cookie']).expect(401)
  } finally {
    vi.useRealTimers()
  }
})

it('парол иваз шуд — браузери дигар мебарояд, ҳамин браузер мемонад', async () => {
  const input = account('devices')
  const here = request.agent(app)
  const other = request.agent(app)
  await here.post('/api/auth/register').send(input).expect(201)
  await other
    .post('/api/auth/login')
    .send({ login: input.username, password: input.password })
    .expect(200)
  const newPassword = randomUUID()
  await here
    .patch('/api/auth/password')
    .send({ currentPassword: input.password, newPassword })
    .expect(204)
  await other.get('/api/auth/me').expect(401)
  await here.get('/api/auth/me').expect(200)
})

it('дар сайт аз як суроға бисёр аккаунт сохтан мумкин нест', async () => {
  const address = 'test-' + prefix
  const data = Array.from({ length: 30 }, () => ({ login: 'register', address }))
  await prisma.loginAttempt.createMany({ data })
  vi.stubEnv('VERCEL', '1')
  expect(await createAccount(account('robot'), address)).toBe('TOO_MANY_ATTEMPTS')
  vi.unstubAllEnvs()
  await prisma.loginAttempt.deleteMany({ where: { address } })
})
