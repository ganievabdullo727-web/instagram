// 006 · Публикации и архив · Dev 2 · Murod
// Адреса и проверка входа готовы. Логику пишите в posts.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import { archivePost, getPostArchive, restorePost } from './archive.service.js'
import { createPost, deletePost, getPost, updatePost } from './posts.service.js'

const postIdParams = z.object({ postId: z.uuid() })
const createBody = z.object({
  mediaIds: z.array(z.uuid()).min(1).max(10),
  caption: z.string().trim().max(2200).optional(),
})
// strict отклоняет попытку прислать новый состав файлов, 006-AC7.
const updateBody = z.strictObject({
  caption: z.string().trim().max(2200).optional(),
  hideLikes: z.boolean().optional(),
  commentsDisabled: z.boolean().optional(),
})

export const postsRouter = Router()

postsRouter.post('/posts', async (request, response) => {
  const body = createBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createPost(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

postsRouter.get('/posts/:postId', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getPost(getUserId(response), params.data.postId)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

postsRouter.patch('/posts/:postId', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = updateBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await updatePost(getUserId(response), params.data.postId, body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})

postsRouter.delete('/posts/:postId', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deletePost(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

postsRouter.put('/posts/:postId/archive', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await archivePost(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

postsRouter.delete('/posts/:postId/archive', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await restorePost(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

postsRouter.get('/me/archive', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getPostArchive(getUserId(response), query.data.cursor))
})
