// 004 · Поиск · Dev 1 · Abdullo
// Адреса и проверка входа готовы. Логику пишите в search.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import {
  clearSearchHistory,
  deleteSearch,
  getSearchHistory,
  searchUsers,
} from './search.service.js'

const searchIdParams = z.object({ searchId: z.uuid() })
const searchQuery = z.object({
  q: z.string().trim().min(1).max(100),
  preview: z.literal('1').optional(),
})

const emptyHistoryInput = z.strictObject({})

export const searchRouter = Router()

searchRouter.get('/search/users', async (request, response) => {
  const site = request.get('sec-fetch-site')
  if (site === 'cross-site' || site === 'same-site') return sendError(response, 'FORBIDDEN')
  const query = searchQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'q')

  if (request.method === 'HEAD') return response.status(200).end()

  const { q, preview } = query.data
  response.json(await searchUsers(getUserId(response), q, preview === undefined))
})

searchRouter.use('/me/search-history', (request, response, next) => {
  const query = emptyHistoryInput.safeParse(request.query)
  const body = emptyHistoryInput.safeParse(request.body ?? {})
  if (!query.success || !body.success) return sendError(response, 'VALIDATION')
  next()
})

searchRouter.get('/me/search-history', async (_request, response) => {
  response.json(await getSearchHistory(getUserId(response)))
})

searchRouter.delete('/me/search-history', async (_request, response) => {
  const code = await clearSearchHistory(getUserId(response))
  if (code) return sendError(response, code)
  response.status(204).end()
})

searchRouter.delete('/me/search-history/:searchId', async (request, response) => {
  const params = searchIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteSearch(getUserId(response), params.data.searchId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
