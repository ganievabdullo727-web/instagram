// 007 · Лента, лайки, комментарии · Dev 2 · Murod
// Адреса и проверка входа готовы. Логику пишите в feed.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery } from '../../lib/validation.js'
import { getFeed, getPostLikes, removePostLike, setPostLike } from './feed.service.js'

const postIdParams = z.object({ postId: z.uuid() })

export const feedRouter = Router()

feedRouter.get('/feed', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getFeed(getUserId(response), query.data.cursor))
})

feedRouter.put('/posts/:postId/like', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setPostLike(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.delete('/posts/:postId/like', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removePostLike(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.get('/posts/:postId/likes', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getPostLikes(getUserId(response), params.data.postId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})
