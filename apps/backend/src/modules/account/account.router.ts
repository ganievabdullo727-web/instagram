import { Router } from 'express'
import { z } from 'zod'
import { getSessionToken, getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField, password, username } from '../../lib/validation.js'
import {
  changePassword,
  getCurrentUser,
  login,
  logout,
  register,
  resetPassword,
} from './account.service.js'
import { clearSessionCookie, setSessionCookie } from './cookies.js'
import { deleteAccount } from './delete-account.service.js'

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
const deleteBody = z.object({
  password: z.string().max(200).optional(),
  username: z.string().trim().max(30).optional(),
})

// Бе даромадан кушода.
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

// Танҳо баъди даромадан.
export const accountRouter = Router()

accountRouter.get('/auth/me', async (_request, response) => {
  const result = await getCurrentUser(getUserId(response))
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

accountRouter.post('/auth/logout', async (request, response) => {
  await logout(getSessionToken(request.headers.cookie) ?? '')
  clearSessionCookie(response)
  response.status(204).end()
})

accountRouter.patch('/auth/password', async (request, response) => {
  const body = passwordBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await changePassword(getUserId(response), body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})

// Пароли нав баъди линки почта.
accountRouter.put('/auth/password', async (request, response) => {
  const body = z.object({ newPassword: password }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const token = getSessionToken(request.headers.cookie) ?? ''
  const code = await resetPassword(token, body.data.newPassword)
  if (code) return sendError(response, code)
  response.status(204).end()
})

accountRouter.delete('/me', async (request, response) => {
  const body = deleteBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await deleteAccount(getUserId(response), body.data)
  if (code) return sendError(response, code)
  clearSessionCookie(response)
  response.status(204).end()
})
