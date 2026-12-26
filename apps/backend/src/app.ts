import express, { type NextFunction, type Request, type Response } from 'express'
import { isNotReady } from './lib/not-ready.js'
import { requireUser } from './lib/require-user.js'
import { sendError } from './lib/send-error.js'
import { allowedOrigins } from './lib/site-url.js'
import { accessRouter } from './modules/access/access.router.js'
import { accountRouter, authRouter } from './modules/account/account.router.js'
import { socialRouter } from './modules/account/social.router.js'
import { adminRouter } from './modules/admin/admin.router.js'
import { commentsRouter } from './modules/comments/comments.router.js'
import { directRouter } from './modules/direct/direct.router.js'
import { groupsRouter } from './modules/direct/groups.router.js'
import { messagesRouter } from './modules/direct/messages.router.js'
import { exploreRouter } from './modules/explore/explore.router.js'
import { feedRouter } from './modules/feed/feed.router.js'
import { liveRouter } from './modules/live/live.router.js'
import { mediaRouter } from './modules/media/media.router.js'
import { notificationsRouter } from './modules/notifications/notifications.router.js'
import { previewRouter } from './modules/preview/preview.router.js'
import { postsRouter } from './modules/posts/posts.router.js'
import { pushRouter } from './modules/push/push.router.js'
import { profileRouter } from './modules/profile/profile.router.js'
import { safetyRouter } from './modules/safety/safety.router.js'
import { searchRouter } from './modules/search/search.router.js'
import { reelsRouter } from './modules/stories-reels/reels.router.js'
import { storiesRouter } from './modules/stories-reels/stories.router.js'
import { tagsRouter } from './modules/tags/tags.router.js'

export const app = express()
app.disable('x-powered-by')
// Дар Vercel суроғаи одамро прокси дар сарлавҳа мефиристад. Он барои лимити кӯшишҳо лозим аст.
if (process.env.VERCEL) app.set('trust proxy', true)
app.use('/api', (request, response, next) => {
  response.set('Cache-Control', 'no-store')
  if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) return next()
  const origin = request.get('origin')
  if (
    (origin && !allowedOrigins().includes(origin)) ||
    (!origin && request.get('sec-fetch-site') === 'cross-site')
  )
    return sendError(response, 'FORBIDDEN')
  next()
})
app.use(express.json({ limit: '100kb' }))

app.get('/health', (_request, response) => {
  response.json({ status: 'ok' })
})

// Бе даромадан танҳо регистратсия ва вход кушода аст.
app.use('/api', authRouter, socialRouter)
app.use('/api', requireUser)

app.use('/api/preview', previewRouter)
app.use('/api/admin', adminRouter)
app.use('/api', accountRouter, profileRouter, accessRouter, searchRouter, safetyRouter)
app.use('/api', postsRouter, feedRouter, commentsRouter, exploreRouter, tagsRouter)
app.use('/api', storiesRouter, reelsRouter, liveRouter)
app.use('/api', directRouter, messagesRouter, groupsRouter)
app.use('/api', notificationsRouter, pushRouter, mediaRouter)

app.use((_request, response) => sendError(response, 'NOT_FOUND'))

app.use((error: unknown, _request: Request, response: Response, next: NextFunction) => {
  if (response.headersSent) return next(error)
  if (isNotReady(error)) return sendError(response, 'NOT_READY')
  if (error instanceof SyntaxError) return sendError(response, 'VALIDATION')
  console.error(error)
  sendError(response, 'SERVER_ERROR')
})
