// 001 · Аккаунт и сеанс · Dev 1 · Abdullo
// Адреса, проверка входа и cookie готовы. Логику пишите в account.service.ts.
import { Router, type Response } from 'express'
import { z } from 'zod'
import { getSessionToken, getUserId, sessionCookie } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField, password, username } from '../../lib/validation.js'
import { changePassword, getCurrentUser, login, logout, register } from './account.service.js'

const registerBody = z.object({
  email: z.string().trim().toLowerCase().pipe(z.email().max(200)),
  username,
  fullName: z.string().trim().min(1).max(100),
  password,
})
const loginBody = z.object({
  login: z.string().trim().toLowerCase().min(1).max(200),
  password: z.string().min(1).max(200),
})
const passwordBody = z.object({
  currentPassword: z.string().min(1).max(200),
  newPassword: password,
})

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: process.env.NODE_ENV === 'production',
} as const

function setSessionCookie(response: Response, token: string, expiresAt: Date) {
  response.cookie(sessionCookie, token, { ...cookieOptions, expires: expiresAt })
}

// Открыты без входа.
export const authRouter = Router()

authRouter.post('/auth/register', async (request, response) => {
  const body = registerBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await register(body.data)
  if (typeof result === 'string') return sendError(response, result)
  setSessionCookie(response, result.token, result.expiresAt)
  response.status(201).json(result.user)
})

authRouter.post('/auth/login', async (request, response) => {
  const body = loginBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await login(body.data, request.ip ?? '')
  if (typeof result === 'string') return sendError(response, result)
  setSessionCookie(response, result.token, result.expiresAt)
  response.json(result.user)
})

// Только после входа.
export const accountRouter = Router()

accountRouter.get('/auth/me', async (_request, response) => {
  const result = await getCurrentUser(getUserId(response))
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

accountRouter.post('/auth/logout', async (request, response) => {
  await logout(getSessionToken(request.headers.cookie) ?? '')
  response.clearCookie(sessionCookie, cookieOptions)
  response.status(204).end()
})

accountRouter.patch('/auth/password', async (request, response) => {
  const body = passwordBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await changePassword(getUserId(response), body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})
