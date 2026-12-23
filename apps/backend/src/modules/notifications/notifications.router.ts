// 012 · Уведомления · Dev 3 · Daler
// Адреса и проверка входа готовы. Логику пишите в notifications.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery } from '../../lib/validation.js'
import { getNotifications, readNotification } from './notifications.service.js'

const notificationIdParams = z.object({ notificationId: z.uuid() })

export const notificationsRouter = Router()

notificationsRouter.get('/notifications', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getNotifications(getUserId(response), query.data.cursor))
})

notificationsRouter.patch('/notifications/:notificationId/read', async (request, response) => {
  const params = notificationIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await readNotification(getUserId(response), params.data.notificationId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
