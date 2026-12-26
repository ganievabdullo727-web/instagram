import { randomUUID } from 'node:crypto'
import request from 'supertest'
import { afterAll, beforeEach, expect, it, vi } from 'vitest'
import { app } from '../src/app.js'
import { prisma } from '../src/lib/prisma.js'
import { checkSmsCode, exchangeCode, sendEmailLink } from '../src/modules/account/supabase.js'
import { password, person, prefix, removePeople } from './person.js'

// Худи Supabase дар тест нест: ҷавобашро мо медиҳем, қоидаҳои худамонро месанҷем.
vi.mock('../src/modules/account/supabase.js', () => ({
  supabaseReady: true,
  newVerifier: () => ({ verifier: 'secret', challenge: 'open' }),
  googleUrl: () => 'https://project.supabase.co/auth/v1/authorize',
  exchangeCode: vi.fn(),
  sendEmailLink: vi.fn(async () => ({})),
  sendSmsCode: vi.fn(async () => ({})),
  checkSmsCode: vi.fn(),
}))

function google(email: string, authId: string = randomUUID()) {
  vi.mocked(exchangeCode).mockResolvedValueOnce({ authId, email, phone: null, fullName: 'Анна' })
}

const callback = '/api/auth/callback?code=code&next='
beforeEach(() => vi.clearAllMocks())
afterAll(async () => {
  await prisma.user.deleteMany({ where: { phone: { startsWith: '992000' } } })
  await removePeople()
})

it('Google: аккаунти нав, бори дуюм ҳамон аккаунт', async () => {
  const email = prefix + 'new@example.test'
  const authId = randomUUID()
  const seen: string[] = []
  for (let i = 0; i < 2; i++) {
    const agent = request.agent(app)
    await agent.get('/api/auth/google').expect(302)
    google(email, authId)
    await agent
      .get(callback + 'home')
      .expect(302)
      .expect('location', '/')
    const { body } = await agent.get('/api/auth/me').expect(200)
    expect(body).toMatchObject({ email, fullName: 'Анна' })
    seen.push(body.id)
  }
  expect(seen[0]).toBe(seen[1])
})

it('бе cookie-и сиррӣ code-и бегона кор намекунад', async () => {
  await request(app)
    .get(callback + 'home')
    .expect(302)
    .expect('location', '/login?error=SOCIAL_FAILED')
  expect(exchangeCode).not.toHaveBeenCalled()
})

it('почтаи тасдиқнашуда: баъди Google пароль ва сеанси кӯҳна кор намекунад', async () => {
  const old = await person('old')
  const agent = request.agent(app)
  await agent.get('/api/auth/google')
  google(old.username + '@example.test')
  await agent.get(callback + 'home').expect('location', '/')
  expect((await agent.get('/api/auth/me').expect(200)).body.id).toBe(old.id)
  await old.agent.get('/api/auth/me').expect(401)
  await old.agent.post('/api/auth/login').send({ login: old.username, password }).expect(401)
})

it('пароли нав танҳо баъди линки почта, номи почтаи бегонаро намегӯем', async () => {
  const user = await person('forgot')
  const email = user.username + '@example.test'
  const agent = request.agent(app)
  await agent.post('/api/auth/recovery').send({ email: 'nobody@example.test' }).expect(204)
  expect(sendEmailLink).not.toHaveBeenCalled()
  await agent.post('/api/auth/recovery').send({ email }).expect(204)
  expect(sendEmailLink).toHaveBeenCalledOnce()

  google(email)
  await agent.get(callback + 'reset').expect('location', '/reset-password')
  const newPassword = randomUUID()
  await agent.put('/api/auth/password').send({ newPassword }).expect(204)
  await agent.put('/api/auth/password').send({ newPassword }).expect(403)
  await request(app)
    .post('/api/auth/login')
    .send({ login: email, password: newPassword })
    .expect(200)
})

it('СМС: рамзи нодуруст, баъд дуруст, ва на зиёда аз 3 СМС ба як рақам', async () => {
  const digits = String(Date.now()).slice(-6)
  const phone = '+992000' + digits
  const agent = request.agent(app)
  for (let i = 0; i < 3; i++) await agent.post('/api/auth/sms').send({ phone }).expect(204)
  await agent.post('/api/auth/sms').send({ phone }).expect(429)

  vi.mocked(checkSmsCode).mockResolvedValueOnce(null)
  const input = { phone, code: '123456' }
  await agent.post('/api/auth/sms/verify').send(input).expect(400, { code: 'WRONG_CODE' })
  vi.mocked(checkSmsCode).mockResolvedValueOnce({
    authId: randomUUID(),
    email: null,
    phone: phone.slice(1),
    fullName: '',
  })
  const { body } = await agent.post('/api/auth/sms/verify').send(input).expect(200)
  expect(body).toMatchObject({ email: null })
  await agent.get('/api/auth/me').expect(200)
})
