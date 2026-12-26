import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField, username } from '../../lib/validation.js'
import { endLive, getLive, getLives, startLive } from './live.service.js'

const usernameParams = z.object({ username })
const liveIdParams = z.object({ liveId: z.uuid() })
const liveBody = z.object({ title: z.string().trim().max(80) })

export const liveRouter = Router()

liveRouter.get('/lives', async (_request, response) => {
  response.json(await getLives(getUserId(response)))
})

liveRouter.get('/lives/:username', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getLive(getUserId(response), params.data.username)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

liveRouter.post('/lives', async (request, response) => {
  const body = liveBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  response.status(201).json(await startLive(getUserId(response), body.data.title))
})

liveRouter.delete('/lives/:liveId', async (request, response) => {
  const params = liveIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await endLive(getUserId(response), params.data.liveId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
