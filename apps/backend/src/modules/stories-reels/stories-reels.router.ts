// 009 · Stories и Reels · Dev 2 · Murod
// Адреса и проверка входа готовы. Логику пишите в stories-reels.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField, username } from '../../lib/validation.js'
import {
  createReel,
  createStory,
  deleteReel,
  deleteStory,
  getReel,
  getReels,
  getStoryArchive,
  getStoryAuthors,
  getStoryViewers,
  getUserStories,
  removeReelLike,
  removeStoryLike,
  setReelLike,
  setStoryLike,
  viewStory,
} from './stories-reels.service.js'

const usernameParams = z.object({ username })
const storyIdParams = z.object({ storyId: z.uuid() })
const reelIdParams = z.object({ reelId: z.uuid() })
const storyBody = z.object({ mediaId: z.uuid() })
const reelBody = z.object({ mediaId: z.uuid(), caption: z.string().trim().max(2200) })

export const storiesReelsRouter = Router()

storiesReelsRouter.get('/stories', async (_request, response) => {
  response.json(await getStoryAuthors(getUserId(response)))
})

storiesReelsRouter.get('/stories/users/:username', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getUserStories(getUserId(response), params.data.username)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

storiesReelsRouter.post('/stories', async (request, response) => {
  const body = storyBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createStory(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

storiesReelsRouter.delete('/stories/:storyId', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteStory(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesReelsRouter.put('/stories/:storyId/like', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setStoryLike(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesReelsRouter.delete('/stories/:storyId/like', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeStoryLike(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesReelsRouter.put('/stories/:storyId/view', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await viewStory(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesReelsRouter.get('/stories/:storyId/viewers', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getStoryViewers(getUserId(response), params.data.storyId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

storiesReelsRouter.get('/me/archive/stories', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getStoryArchive(getUserId(response), query.data.cursor))
})

storiesReelsRouter.get('/reels', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getReels(getUserId(response), query.data.cursor))
})

storiesReelsRouter.post('/reels', async (request, response) => {
  const body = reelBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createReel(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

storiesReelsRouter.get('/reels/:reelId', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getReel(getUserId(response), params.data.reelId)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

storiesReelsRouter.delete('/reels/:reelId', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteReel(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesReelsRouter.put('/reels/:reelId/like', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setReelLike(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesReelsRouter.delete('/reels/:reelId/like', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeReelLike(getUserId(response), params.data.reelId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
