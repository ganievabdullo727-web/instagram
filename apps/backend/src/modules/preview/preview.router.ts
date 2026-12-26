import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { getField, username } from '../../lib/validation.js'
import {
  createHighlight,
  deleteHighlight,
  deleteNote,
  getHighlightMedia,
  getHighlights,
  getHighlightStories,
  getNotes,
  getRecommendations,
  saveNote,
} from './preview.service.js'

export const previewRouter = Router()
const noteBody = z.object({ text: z.string().trim().min(1).max(60) })
const highlightBody = z.object({
  title: z.string().trim().min(1).max(40),
  storyIds: z
    .array(z.uuid())
    .min(1)
    .max(10)
    .refine((ids) => new Set(ids).size === ids.length),
})

previewRouter.get('/notes', async (_request, response) => {
  response.json(await getNotes(getUserId(response)))
})

previewRouter.put('/notes', async (request, response) => {
  const result = noteBody.safeParse(request.body)
  if (!result.success) return sendError(response, 'VALIDATION', getField(result.error))
  response.json(await saveNote(getUserId(response), result.data.text))
})

previewRouter.delete('/notes', async (_request, response) => {
  await deleteNote(getUserId(response))
  response.status(204).end()
})

previewRouter.get('/highlights/media/:mediaId', async (request, response, next) => {
  const id = z.uuid().safeParse(request.params.mediaId)
  if (!id.success) return sendError(response, 'NOT_FOUND')
  const file = await getHighlightMedia(getUserId(response), id.data)
  if (!file || typeof file === 'string') return sendError(response, 'NOT_FOUND')
  response.type(file.mimeType).sendFile(file.path, (error) => {
    if (!error || response.headersSent) return
    if ('status' in error && error.status === 404) return sendError(response, 'NOT_FOUND')
    next(error)
  })
})

previewRouter.get('/highlights/:username', async (request, response) => {
  const name = username.safeParse(request.params.username)
  if (!name.success) return sendError(response, 'NOT_FOUND')
  response.json(await getHighlights(getUserId(response), name.data))
})

previewRouter.get('/highlight-stories', async (_request, response) => {
  response.json(await getHighlightStories(getUserId(response)))
})

previewRouter.post('/highlights', async (request, response) => {
  const result = highlightBody.safeParse(request.body)
  if (!result.success) return sendError(response, 'VALIDATION', getField(result.error))
  const highlight = await createHighlight(
    getUserId(response),
    result.data.title,
    result.data.storyIds,
  )
  if (!highlight) return sendError(response, 'NOT_FOUND')
  response.status(201).json(highlight)
})

previewRouter.delete('/highlights/:id', async (request, response) => {
  const id = z.uuid().safeParse(request.params.id)
  if (!id.success || !(await deleteHighlight(getUserId(response), id.data)))
    return sendError(response, 'NOT_FOUND')
  response.status(204).end()
})

previewRouter.get('/recommendations', async (_request, response) => {
  response.json(await getRecommendations(getUserId(response)))
})
