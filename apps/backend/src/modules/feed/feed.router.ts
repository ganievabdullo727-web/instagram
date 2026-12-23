// 007 · Лента, лайки, комментарии · Dev 2 · Murod
// Адреса и проверка входа готовы. Логику пишите в feed.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import {
  createComment,
  deleteComment,
  getComments,
  getFeed,
  getPostLikes,
  getReplies,
  removeCommentLike,
  removePostLike,
  setCommentLike,
  setPostLike,
} from './feed.service.js'

const postIdParams = z.object({ postId: z.uuid() })
const commentIdParams = z.object({ commentId: z.uuid() })
const commentBody = z.object({
  text: z.string().trim().min(1).max(2200),
  parentId: z.uuid().optional(),
})

export const feedRouter = Router()

feedRouter.get('/feed', async (request, response) => {
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  response.json(await getFeed(getUserId(response), query.data.cursor))
})

feedRouter.put('/posts/:postId/like', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setPostLike(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.delete('/posts/:postId/like', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removePostLike(getUserId(response), params.data.postId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.get('/posts/:postId/likes', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getPostLikes(getUserId(response), params.data.postId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

feedRouter.get('/posts/:postId/comments', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getComments(getUserId(response), params.data.postId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

feedRouter.get('/comments/:commentId/replies', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getReplies(getUserId(response), params.data.commentId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

feedRouter.post('/posts/:postId/comments', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = commentBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createComment(getUserId(response), params.data.postId, body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

feedRouter.delete('/comments/:commentId', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteComment(getUserId(response), params.data.commentId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.put('/comments/:commentId/like', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setCommentLike(getUserId(response), params.data.commentId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

feedRouter.delete('/comments/:commentId/like', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeCommentLike(getUserId(response), params.data.commentId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
