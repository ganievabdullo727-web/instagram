import express, { type NextFunction, type Request, type Response } from 'express'
import { isNotReady } from './lib/not-ready.js'
import { requireUser } from './lib/require-user.js'
import { sendError } from './lib/send-error.js'
import { accessRouter } from './modules/access/access.router.js'
import { accountRouter, authRouter } from './modules/account/account.router.js'
import { directRouter } from './modules/direct/direct.router.js'
import { exploreRouter } from './modules/explore/explore.router.js'
import { feedRouter } from './modules/feed/feed.router.js'
import { mediaRouter } from './modules/media/media.router.js'
import { notificationsRouter } from './modules/notifications/notifications.router.js'
import { previewRouter } from './modules/preview/preview.router.js'
import { postsRouter } from './modules/posts/posts.router.js'
import { profileRouter } from './modules/profile/profile.router.js'
import { searchRouter } from './modules/search/search.router.js'
import { storiesReelsRouter } from './modules/stories-reels/stories-reels.router.js'

export const app = express()
app.disable('x-powered-by')
app.use('/api', (request, response, next) => {
  response.set('Cache-Control', 'no-store')
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next()
  const origin = request.get('origin')
  // Vercel сам сообщает адреса этой выкладки.
  const hosted = [
    process.env.VERCEL_PROJECT_PRODUCTION_URL,
    process.env.VERCEL_BRANCH_URL,
    process.env.VERCEL_URL,
  ]
    .filter(Boolean)
    .map((host) => 'https://' + host)
  let allowed = ['http://127.0.0.1:3000', 'http://localhost:3000', 'http://127.0.0.1:3100']
  if (hosted.length) allowed = hosted
  if (process.env.WEB_ORIGIN) allowed = [process.env.WEB_ORIGIN]
  if (
    (origin && !allowed.includes(origin)) ||
    (!origin && request.get('sec-fetch-site') === 'cross-site')
  )
    return sendError(response, 'FORBIDDEN')
  next()
})
app.use(express.json({ limit: '100kb' }))

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' })
})

// Без входа открыты только регистрация и вход.
app.use('/api', authRouter)
app.use('/api', requireUser)
if (process.env.TEAM_PREVIEW_DEMO === '1') app.use('/api/preview', previewRouter)

// Dev 1 · Abdullo
app.use('/api', accountRouter, profileRouter, accessRouter, searchRouter)
// Dev 2 · Murod
app.use('/api', postsRouter, feedRouter, exploreRouter, storiesReelsRouter)
// Dev 3 · Daler
app.use('/api', directRouter, notificationsRouter, mediaRouter)

app.use((_request, response) => sendError(response, 'NOT_FOUND'))

app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
  if (response.headersSent) return next(error)
  if (isNotReady(error)) return sendError(response, 'NOT_READY')
  if (error instanceof SyntaxError) return sendError(response, 'VALIDATION')
  console.error(error)
  sendError(response, 'SERVER_ERROR')
})
