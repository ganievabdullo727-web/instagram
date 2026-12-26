import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import {
  clearConversation,
  deleteConversation,
  getConversation,
  getConversations,
  openConversation,
} from './conversations.service.js'
import { deleteMyNote, getMyNotes, noteTracks, saveMyNote } from './notes.service.js'

const conversationIdParams = z.object({ conversationId: z.uuid() })
const openBody = z.object({ userId: z.uuid() })
const forWhom = z.object({ for: z.enum(['me', 'all']) })
const noteBody = z
  .object({ text: z.string().trim().max(60), track: z.enum(noteTracks).nullish() })
  // Музыка занимает три знака из 60 в той же колонке.
  .refine((data) => (data.track ? data.text.length <= 57 : data.text.length > 0))

export const directRouter = Router()

// Заметкаҳо пеш аз /direct/:conversationId меистанд, вагарна калимаи notes ID-и чат мешавад.
directRouter.get('/direct/notes', async (_request, response) => {
  response.json(await getMyNotes(getUserId(response)))
})

directRouter.put('/direct/notes', async (request, response) => {
  const body = noteBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  response.json(
    await saveMyNote(getUserId(response), {
      text: body.data.text,
      track: body.data.track ?? null,
    }),
  )
})

directRouter.delete('/direct/notes', async (_request, response) => {
  await deleteMyNote(getUserId(response))
  response.status(204).end()
})

directRouter.get('/direct', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getConversations(getUserId(response), query.data.cursor))
})

directRouter.post('/direct', async (request, response) => {
  const body = openBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await openConversation(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

directRouter.get('/direct/:conversationId', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getConversation(getUserId(response), params.data.conversationId)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

// ?for=me — танҳо аз худам, ?for=all — аз ҳама.
directRouter.delete('/direct/:conversationId', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = forWhom.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'for')

  const remove = query.data.for === 'me' ? clearConversation : deleteConversation
  const code = await remove(getUserId(response), params.data.conversationId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
