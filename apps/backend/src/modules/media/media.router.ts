// 013 · Медиа · Dev 3 · Daler
// Адреса и проверка входа готовы. Логику пишите в media.service.ts.
import { Router } from 'express'
import { basename, dirname } from 'node:path'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { maxVideoSize } from './media.files.js'
import { getMediaFile } from './media.service.js'
import { saveMedia } from './upload.service.js'
import { blobStorage, dropFile, readBlob } from './media.storage.js'
import { handleUpload, type HandleUploadBody } from '@vercel/blob/client'

const uploadQuery = z.object({ purpose: z.enum(['AVATAR', 'POST', 'STORY', 'REEL', 'MESSAGE']) })
const completeBody = uploadQuery.extend({ pathname: z.string().regex(/^incoming\/[\w-]+$/) })
const mediaIdParams = z.object({ mediaId: z.uuid() })

export const mediaRouter = Router()

// Тело запроса — сам файл, без формы. Поэтому отдельная библиотека для загрузки не нужна.
mediaRouter.post('/media', async (request, response) => {
  const query = uploadQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'purpose')

  const result = await saveMedia(getUserId(response), query.data.purpose, request)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

// На Vercel тело запроса к серверу ограничено 4,5 МБ, поэтому браузер кладёт файл прямо в Blob
// (/media/blob выдаёт ему разрешение), а /media/complete проверяет и сохраняет его как обычно.
mediaRouter.post('/media/blob', async (request, response) => {
  if (!blobStorage) return sendError(response, 'NOT_FOUND')
  const result = await handleUpload({
    body: request.body as HandleUploadBody,
    request,
    onBeforeGenerateToken: async (pathname) => {
      if (!pathname.startsWith('incoming/')) throw new Error('Недопустимый путь файла.')
      return { maximumSizeInBytes: maxVideoSize, addRandomSuffix: true }
    },
  })
  response.json(result)
})

mediaRouter.post('/media/complete', async (request, response) => {
  const body = completeBody.safeParse(request.body)
  if (!blobStorage || !body.success) return sendError(response, 'VALIDATION', 'pathname')
  const file = await readBlob(body.data.pathname)
  if (!file) return sendError(response, 'NOT_FOUND')
  try {
    const result = await saveMedia(getUserId(response), body.data.purpose, file)
    if (typeof result === 'string') return sendError(response, result)
    response.status(201).json(result)
  } finally {
    await dropFile(body.data.pathname)
  }
})

// sendFile сам отвечает на Range, без него iPhone не проиграет видео.
mediaRouter.get('/media/:mediaId', async (request, response, next) => {
  const params = mediaIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getMediaFile(getUserId(response), params.data.mediaId)
  if (typeof result === 'string') return sendError(response, result)
  response.set('Cache-Control', 'private, no-store')
  response.set('X-Content-Type-Options', 'nosniff')
  const options = { root: dirname(result.path) }
  response.type(result.mimeType).sendFile(basename(result.path), options, (error) => {
    if (!error || response.headersSent) return
    // Запись есть, а файл с диска пропал: для зрителя это «не найдено», а не сбой сервера.
    if ('status' in error && error.status === 404) {
      // Тип уже выставлен по файлу, а ответ с ошибкой — JSON.
      response.type('json')
      return sendError(response, 'NOT_FOUND')
    }
    next(error)
  })
})
