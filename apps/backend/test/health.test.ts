import request from 'supertest'
import { expect, it } from 'vitest'
import { app } from '../src/app.js'

it('GET /health подтверждает запуск сервера без доступа к базе', async () => {
  const response = await request(app).get('/health').expect(200)
  expect(response.body).toEqual({ status: 'ok' })
  expect(response.headers).not.toHaveProperty('x-powered-by')
})
