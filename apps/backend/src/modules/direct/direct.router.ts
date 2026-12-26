// 011 · Direct · Dev 3 · Daler
// Адреса и проверка входа готовы. Логику пишите в direct.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import {
  deleteMessage,
  deleteMyNote,
  getConversation,
  getConversations,
  getMessages,
  openConversation,
  getMyNotes,
  noteTracks,
  readMessages,
  removeReaction,
  saveMyNote,
  sendMessage,
  setReaction,
  viewSnapshot,
} from './direct.service.js'

const conversationIdParams = z.object({ conversationId: z.uuid() })
const messageIdParams = z.object({ messageId: z.uuid() })
const openBody = z.object({ userId: z.uuid() })
const messageBody = z
  .object({
    text: z.string().trim().min(1).max(5000).optional(),
    mediaId: z.uuid().optional(),
    postId: z.uuid().optional(),
    snapshot: z.boolean().optional(),
  })
  .refine((data) => data.text || data.mediaId || data.postId)
  .refine((data) => !data.snapshot || (data.mediaId && !data.text && !data.postId))
// Только эмодзи: реакция не должна заменять текст сообщения.
const emojiPattern =
  /^\p{Extended_Pictographic}[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f]*$/u
const reactionBody = z.object({ emoji: z.string().max(16).regex(emojiPattern) })

const noteBody = z
  .object({ text: z.string().trim().max(60), track: z.enum(noteTracks).nullish() })
  // Музыка занимает три знака из 60 в той же колонке.
  .refine((data) => (data.track ? data.text.length <= 57 : data.text.length > 0))

export const directRouter = Router()

// Заметки стоят раньше /direct/:conversationId, иначе слово notes считалось бы номером диалога.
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

directRouter.get('/direct/:conversationId/messages', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getMessages(
    getUserId(response),
    params.data.conversationId,
    query.data.cursor,
  )
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

directRouter.post('/direct/:conversationId/messages', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = messageBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await sendMessage(getUserId(response), params.data.conversationId, body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

directRouter.put('/direct/:conversationId/read', async (request, response) => {
  const params = conversationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await readMessages(getUserId(response), params.data.conversationId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

directRouter.delete('/messages/:messageId', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteMessage(getUserId(response), params.data.messageId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

directRouter.put('/messages/:messageId/view', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await viewSnapshot(getUserId(response), params.data.messageId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

directRouter.put('/messages/:messageId/reaction', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = reactionBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await setReaction(getUserId(response), params.data.messageId, body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})

directRouter.delete('/messages/:messageId/reaction', async (request, response) => {
  const params = messageIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeReaction(getUserId(response), params.data.messageId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
