// 008 · Explore и сохранённое · Dev 2 · Murod
// Адреса и проверка входа готовы. Логику пишите в explore.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery } from '../../lib/validation.js'
import { getExplore } from './explore.service.js'
import { getSaved, savePost, saveReel, unsavePost, unsaveReel } from './saved.service.js'

const postIdParams = z.object({ postId: z.uuid() })
const reelIdParams = z.object({ reelId: z.uuid() })
// У Explore свой курсор: балл популярности, дата и ID.
const exploreQuery = z.object({ cursor: z.string().max(200).optional() })

export const exploreRouter = Router()

exploreRouter.get('/explore', async (request, response) => {
  const query = exploreQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getExplore(getUserId(response), query.data.cursor))
})

exploreRouter.get('/me/saved', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getSaved(getUserId(response), query.data.cursor))
})

exploreRouter.put('/me/saved/posts/:postId', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await savePost(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

exploreRouter.delete('/me/saved/posts/:postId', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await unsavePost(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

exploreRouter.put('/me/saved/reels/:reelId', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await saveReel(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

exploreRouter.delete('/me/saved/reels/:reelId', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await unsaveReel(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
