import { Router } from 'express'
import { basename, dirname } from 'node:path'
import { z } from 'zod'
import { prisma } from '../../lib/prisma.js'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import { getReportFile } from '../media/media.service.js'
import { closeReport, deleteUser, getReports, getStats, getUsers, setBan } from './admin.service.js'

const userIdParams = z.object({ userId: z.uuid() })
const reportIdParams = z.object({ reportId: z.uuid() })
const usersQuery = cursorQuery.extend({ q: z.string().trim().max(100).default('') })
const reportsQuery = cursorQuery.extend({ state: z.enum(['open', 'closed']).default('open') })

export const adminRouter = Router()

// Ҳар дархост нақшро аз база месанҷад. Барои одами оддӣ ин суроға гӯё вуҷуд надорад.
adminRouter.use(async (_request, response, next) => {
  const admin = await prisma.user.count({ where: { id: getUserId(response), role: 'ADMIN' } })
  if (admin === 0) return sendError(response, 'NOT_FOUND')
  next()
})

adminRouter.get('/stats', async (_request, response) => {
  response.json(await getStats())
})

adminRouter.get('/users', async (request, response) => {
  const query = usersQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', getField(query.error))
  response.json(await getUsers(query.data.q, query.data.cursor))
})

adminRouter.put('/users/:userId/ban', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setBan(params.data.userId, true)
  if (code) return sendError(response, code)
  response.status(204).end()
})

adminRouter.delete('/users/:userId/ban', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setBan(params.data.userId, false)
  if (code) return sendError(response, code)
  response.status(204).end()
})

adminRouter.delete('/users/:userId', async (request, response) => {
  const params = userIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteUser(params.data.userId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

adminRouter.get('/reports', async (request, response) => {
  const query = reportsQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', getField(query.error))
  response.json(await getReports(query.data.state === 'closed', query.data.cursor))
})

adminRouter.post('/reports/:reportId/close', async (request, response) => {
  const params = reportIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = z.object({ remove: z.boolean() }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await closeReport(params.data.reportId, body.data.remove)
  if (code) return sendError(response, code)
  response.status(204).end()
})

// Файли чизе, ки аз он шикоят карданд. Файли дигарро админ ҳам намебинад.
adminRouter.get('/reports/:reportId/media', async (request, response, next) => {
  const params = reportIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const file = await getReportFile(params.data.reportId)
  if (!file) return sendError(response, 'NOT_FOUND')
  response.set('X-Content-Type-Options', 'nosniff')
  const options = { root: dirname(file.path) }
  response.type(file.mimeType).sendFile(basename(file.path), options, (error) => {
    if (error && !response.headersSent) next(error)
  })
})
