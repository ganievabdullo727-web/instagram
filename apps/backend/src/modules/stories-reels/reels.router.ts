import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import {
  createReel,
  deleteReel,
  getReel,
  getReels,
  removeReelLike,
  setReelLike,
} from './reels.service.js'

const reelIdParams = z.object({ reelId: z.uuid() })
const reelBody = z.object({ mediaId: z.uuid(), caption: z.string().trim().max(2200) })

export const reelsRouter = Router()

reelsRouter.get('/reels', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getReels(getUserId(response), query.data.cursor))
})

reelsRouter.post('/reels', async (request, response) => {
  const body = reelBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createReel(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

reelsRouter.get('/reels/:reelId', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getReel(getUserId(response), params.data.reelId)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

reelsRouter.delete('/reels/:reelId', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteReel(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

reelsRouter.put('/reels/:reelId/like', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setReelLike(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

reelsRouter.delete('/reels/:reelId/like', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeReelLike(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
