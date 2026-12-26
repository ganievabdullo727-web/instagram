// 003 · Подписки и доступ · Dev 1 · Abdullo
// Адреса и проверка входа готовы. Логику пишите в access.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery } from '../../lib/validation.js'
import {
  acceptFollowRequest,
  followUser,
  getFollowRequests,
  rejectFollowRequest,
  removeFollower,
  unfollowUser,
} from './follows.service.js'

const userIdParams = z.object({ userId: z.uuid() })
const requestIdParams = z.object({ requestId: z.uuid() })

export const accessRouter = Router()

accessRouter.put('/follows/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await followUser(getUserId(response), params.data.userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

accessRouter.delete('/follows/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await unfollowUser(getUserId(response), params.data.userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

accessRouter.get('/follow-requests', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getFollowRequests(getUserId(response), query.data.cursor))
})

accessRouter.put('/follow-requests/:requestId', async (request, response) => {
  const params = requestIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await acceptFollowRequest(getUserId(response), params.data.requestId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

accessRouter.delete('/follow-requests/:requestId', async (request, response) => {
  const params = requestIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await rejectFollowRequest(getUserId(response), params.data.requestId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

accessRouter.delete('/me/followers/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeFollower(getUserId(response), params.data.userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
