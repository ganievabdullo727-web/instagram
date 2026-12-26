import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField } from '../../lib/validation.js'
import { pushKey, removeDevice, saveDevice } from './push.service.js'

// Сервер ба ҳамин суроға дархост мефиристад, барои ҳамин танҳо хидматҳои push-и браузерҳо мумкин.
const hosts = [
  'fcm.googleapis.com',
  '.push.apple.com',
  '.push.services.mozilla.com',
  '.notify.windows.com',
]
const endpoint = z
  .url({ protocol: /^https$/ })
  .max(1000)
  .refine((text) => {
    const { hostname } = new URL(text)
    return (
      hosts.find((el) => hostname === el || (el[0] === '.' && hostname.endsWith(el))) !== undefined
    )
  })
const deviceBody = z.object({
  endpoint,
  keys: z.object({ p256dh: z.string().max(200), auth: z.string().max(100) }),
})

export const pushRouter = Router()

// Калиди кушода. null — push дар ин сервер хомӯш аст.
pushRouter.get('/push', (_request, response) => {
  response.json({ key: pushKey })
})

pushRouter.put('/push', async (request, response) => {
  const body = deviceBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  await saveDevice(getUserId(response), body.data)
  response.status(204).end()
})

pushRouter.delete('/push', async (request, response) => {
  const body = z.object({ endpoint }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  await removeDevice(getUserId(response), body.data.endpoint)
  response.status(204).end()
})
