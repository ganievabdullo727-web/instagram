import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import {
  deleteMessage,
  forwardMessage,
  hideMessage,
  removeReaction,
  setReaction,
  viewSnapshot,
} from './message-actions.service.js'
import { getMessages, readMessages, sendMessage } from './messages.service.js'

const conversationIdParams = z.object({ conversationId: z.uuid() })
const messageIdParams = z.object({ messageId: z.uuid() })
const year = 365 * 24 * 60 * 60 * 1000

const messageBody = z
  .object({
    text: z.string().trim().min(1).max(5000).optional(),
    mediaId: z.uuid().optional(),
    postId: z.uuid().optional(),
    reelId: z.uuid().optional(),
    storyId: z.uuid().optional(),
    replyToId: z.uuid().optional(),
    snapshot: z.boolean().optional(),
    openAt: z.iso.datetime().optional(),
  })
  .refine((data) => data.text || data.mediaId || data.postId || data.reelId || data.storyId)
  .refine((data) => !data.snapshot || (data.mediaId && !data.text && !data.postId && !data.openAt))
  // Капсула: аз як дақиқа то як сол пеш.
  .refine((data) => {
    if (!data.openAt) return true
    const left = new Date(data.openAt).getTime() - Date.now()
    return left > 0 && left <= year
  })
// Танҳо эмодзи, на матн.
const emojiPattern =
  /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*$/u
const reactionBody = z.object({ emoji: z.string().max(16).regex(emojiPattern) })
const forWhom = z.object({ for: z.enum(['me', 'all']).default('all') })

export const messagesRouter = Router()

messagesRouter.get('/direct/:conversationId/messages', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const { conversationId } = params.data
  const result = await getMessages(getUserId(response), conversationId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

messagesRouter.post('/direct/:conversationId/messages', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = messageBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await sendMessage(getUserId(response), params.data.conversationId, body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

messagesRouter.put('/direct/:conversationId/read', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await readMessages(getUserId(response), params.data.conversationId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

// ?for=me — танҳо аз худам, ?for=all — аз ҳама.
messagesRouter.delete('/messages/:messageId', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = forWhom.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'for')

  const remove = query.data.for === 'me' ? hideMessage : deleteMessage
  const code = await remove(getUserId(response), params.data.messageId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

messagesRouter.post('/messages/:messageId/forward', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = conversationIdParams.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await forwardMessage(getUserId(response), params.data.messageId, body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})

messagesRouter.put('/messages/:messageId/view', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await viewSnapshot(getUserId(response), params.data.messageId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

messagesRouter.put('/messages/:messageId/reaction', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = reactionBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await setReaction(getUserId(response), params.data.messageId, body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})

messagesRouter.delete('/messages/:messageId/reaction', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeReaction(getUserId(response), params.data.messageId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
