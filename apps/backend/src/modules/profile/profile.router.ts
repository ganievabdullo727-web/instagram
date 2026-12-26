// 002 · Профиль · Dev 1 · Abdullo
// Адреса и проверка входа готовы. Логику пишите в profile.service.ts.
import { Router } from 'express'
import { z } from 'zod'
import { getUserId } from '../../lib/require-user.js'
import { sendError } from '../../lib/send-error.js'
import { cursorQuery, getField, username } from '../../lib/validation.js'
import {
  getFollowers,
  getFollowing,
  getProfilePosts,
  getProfileReels,
} from './profile-lists.service.js'
import { getProfile, getProfileSettings, updateProfile } from './profile.service.js'

const usernameParams = z.object({ username })
const settingsBody = z.strictObject({
  username,
  fullName: z.string().trim().min(1).max(100),
  bio: z.string().trim().max(150),
  website: z.union([z.literal(''), z.httpUrl().max(200)]),
  gender: z.enum(['MALE', 'FEMALE', 'OTHER']).nullable(),
  isPrivate: z.boolean(),
  avatarId: z.uuid().nullable(),
})

export const profileRouter = Router()

profileRouter.get('/me/profile', async (_request, response) => {
  const result = await getProfileSettings(getUserId(response))
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

profileRouter.patch('/me/profile', async (request, response) => {
  const body = settingsBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const code = await updateProfile(getUserId(response), body.data)
  if (code) return sendError(response, code)
  response.status(204).end()
})

profileRouter.get('/profiles/:username', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')

  const result = await getProfile(getUserId(response), params.data.username)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

profileRouter.get('/profiles/:username/followers', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getFollowers(getUserId(response), params.data.username, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

profileRouter.get('/profiles/:username/following', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getFollowing(getUserId(response), params.data.username, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

profileRouter.get('/profiles/:username/posts', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getProfilePosts(getUserId(response), params.data.username, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})

profileRouter.get('/profiles/:username/reels', async (request, response) => {
  const params = usernameParams.safeParse(request.params)
  if (!params.success) return sendError(response, 'NOT_FOUND')
  const query = cursorQuery.safeParse(request.query)
  if (!query.success) return sendError(response, 'VALIDATION', 'cursor')

  const result = await getProfileReels(getUserId(response), params.data.username, query.data.cursor)
  if (typeof result === 'string') return sendError(response, result)
  response.json(result)
})
