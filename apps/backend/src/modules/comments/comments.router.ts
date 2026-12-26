import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField } from '../../lib/validation.js'
import { removeCommentLike, setCommentLike } from './comment-likes.service.js'
import { createComment, deleteComment, getComments, getReplies } from './comments.service.js'

const postIdParams = z.object({ postId: z.uuid() })
const reelIdParams = z.object({ reelId: z.uuid() })
const commentIdParams = z.object({ commentId: z.uuid() })
const commentBody = z.object({
  text: z.string().trim().min(1).max(2200),
  parentId: z.uuid().optional(),
})

export const commentsRouter = Router()

// Комментарийҳои пост
commentsRouter.get('/posts/:postId/comments', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getComments(getUserId(response), params.data, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

commentsRouter.post('/posts/:postId/comments', async (request, response) => {
  const params = postIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = commentBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createComment(getUserId(response), params.data, body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

// Комментарийҳои Reel
commentsRouter.get('/reels/:reelId/comments', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getComments(getUserId(response), params.data, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

commentsRouter.post('/reels/:reelId/comments', async (request, response) => {
  const params = reelIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const body = commentBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await createComment(getUserId(response), params.data, body.data)
  if (typeof result === 'string') return sendError(response, result)
  response.status(201).json(result)
})

// Барои ҳарду якхела: ҷавобҳо, нест кардан, лайк
commentsRouter.get('/comments/:commentId/replies', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getReplies(getUserId(response), params.data.commentId, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

commentsRouter.delete('/comments/:commentId', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await deleteComment(getUserId(response), params.data.commentId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

commentsRouter.put('/comments/:commentId/like', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await setCommentLike(getUserId(response), params.data.commentId)
  if (code) return sendError(response, code)
  response.status(204).end()
})

commentsRouter.delete('/comments/:commentId/like', async (request, response) => {
  const params = commentIdParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const code = await removeCommentLike(getUserId(response), params.data.commentId)
  if (code) return sendError(response, code)
  response.status(204).end()
})
