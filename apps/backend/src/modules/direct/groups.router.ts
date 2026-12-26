import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField } from '../../lib/validation.js'
import { addMembers, createGroup, maxMembers, removeMember, renameGroup } from './groups.service.js'

const groupParams = z.object({ conversationId: z.uuid() })
const memberParams = groupParams.extend({ userId: z.uuid() })
const title = z.string().trim().min(1).max(60)
const userIds = z
  .array(z.uuid())
  .min(1)
  .max(maxMembers - 1)

export const groupsRouter = Router()

groupsRouter.post('/groups', async (request, response) => {
  const body = z.object({ title, userIds }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createGroup(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

groupsRouter.patch('/groups/:conversationId', async (request, response) => {
  const params = groupParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = z.object({ title }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const { conversationId } = params.data
  const code = await renameGroup(getUserId(response), conversationId, body.data.title)
  if (code) return sendError(response, code)
  response.status(204).end()
})

groupsRouter.post('/groups/:conversationId/members', async (request, response) => {
  const params = groupParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = z.object({ userIds }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const { conversationId } = params.data
  const code = await addMembers(getUserId(response), conversationId, body.data.userIds)
  if (code) return sendError(response, code)
  response.status(204).end()
})

groupsRouter.delete('/groups/:conversationId/members/:userId', async (request, response) => {
  const params = memberParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const { conversationId, userId } = params.data
  const code = await removeMember(getUserId(response), conversationId, userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
