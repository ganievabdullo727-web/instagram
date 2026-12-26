import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery } from '../../lib/validation.js'
import { getTagPage, searchTags } from './tags.service.js'

const tag = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[\p{L}\p{N}_]{1,50}$/u)

export const tagsRouter = Router()

tagsRouter.get('/tags/:tag', async (request, response) => {
  const params = z.object({ tag }).safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getTagPage(getUserId(response), params.data.tag, query.data.cursor))
})

tagsRouter.get('/search/tags', async (request, response) => {
  const query = z.object({ q: tag }).safeParse(request.query)
  // Матн ба хештег монанд нест — ҳеҷ чиз намеёбем, ин хато нест.
  if (!query.success) return response.json([])

  response.json(await searchTags(getUserId(response), query.data.q))
})
