import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField, username } from '../../lib/validation.js'
import {
  createStory,
  deleteStory,
  getStory,
  getStoryAuthors,
  getUserStories,
  removeStoryLike,
  setStoryLike,
} from './stories.service.js'
import { getStoryArchive, getStoryViewers, viewStory } from './story-views.service.js'

const usernameParams = z.object({ username })
const storyIdParams = z.object({ storyId: z.uuid() })
const storyBody = z.object({ mediaId: z.uuid(), closeOnly: z.boolean().optional() })

export const storiesRouter = Router()

storiesRouter.get('/stories', async (_request, response) => {
  response.json(await getStoryAuthors(getUserId(response)))
})

storiesRouter.get('/stories/users/:username', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getUserStories(getUserId(response), params.data.username)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

storiesRouter.post('/stories', async (request, response) => {
  const body = storyBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createStory(getUserId(response), body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

storiesRouter.get('/stories/:storyId', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getStory(getUserId(response), params.data.storyId)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

storiesRouter.delete('/stories/:storyId', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteStory(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesRouter.put('/stories/:storyId/like', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setStoryLike(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesRouter.delete('/stories/:storyId/like', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeStoryLike(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesRouter.put('/stories/:storyId/view', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await viewStory(getUserId(response), params.data.storyId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

storiesRouter.get('/stories/:storyId/viewers', async (request, response) => {
  const params = storyIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getStoryViewers(getUserId(response), params.data.storyId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

storiesRouter.get('/me/archive/stories', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getStoryArchive(getUserId(response), query.data.cursor))
})
