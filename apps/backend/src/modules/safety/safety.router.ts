import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField } from '../../lib/validation.js'
import {
  addCloseFriend,
  blockUser,
  createReport,
  getBlocked,
  getCloseFriends,
  removeCloseFriend,
  unblockUser,
} from './safety.service.js'

const userIdParams = z.object({ userId: z.uuid() })
const reportBody = z.object({
  type: z.enum(['USER', 'POST', 'REEL', 'STORY', 'COMMENT']),
  id: z.uuid(),
  reason: z.enum(['SPAM', 'ABUSE', 'NUDITY', 'VIOLENCE', 'FAKE', 'OTHER']),
  text: z.string().trim().max(500).default(''),
})

export const safetyRouter = Router()

// Блок
safetyRouter.get('/me/blocked', async (_request, response) => {
  response.json(await getBlocked(getUserId(response)))
})

safetyRouter.put('/me/blocked/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await blockUser(getUserId(response), params.data.userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

safetyRouter.delete('/me/blocked/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  await unblockUser(getUserId(response), params.data.userId)
  response.status(204).end()
})

// Дӯстони наздик
safetyRouter.get('/me/close-friends', async (_request, response) => {
  response.json(await getCloseFriends(getUserId(response)))
})

safetyRouter.put('/me/close-friends/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await addCloseFriend(getUserId(response), params.data.userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

safetyRouter.delete('/me/close-friends/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  await removeCloseFriend(getUserId(response), params.data.userId)
  response.status(204).end()
})

// Жалоба
safetyRouter.post('/reports', async (request, response) => {
  const body = reportBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await createReport(getUserId(response), body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})
