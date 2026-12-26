import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { siteUrl } from '../../lib/site-url.js'
import { sendError } from '../../lib/send-error.js'
import { getField } from '../../lib/validation.js'
import { cookieOptions, setSessionCookie } from './cookies.js'
import { tooManyAttempts } from './sessions.js'
import { loginWith, loginWithSms, requestSms } from './social.service.js'
import { exchangeCode, googleUrl, newVerifier, sendEmailLink, supabaseReady } from './supabase.js'
import { prisma } from '../../lib/prisma.js'

const phone = z
  .string()
  .transform((text) => text.replace(/[\s()-]/g, ''))
  .pipe(z.string().regex(/^\+[1-9]\d{7,14}$/))
const emailBody = z.object({ email: z.string().trim().toLowerCase().pipe(z.email().max(200)) })

const verifierCookie = 'auth_verifier'
const callbackUrl = (next: 'home' | 'reset') => `${siteUrl()}/api/auth/callback?next=${next}`

// Сирри PKCE 10 дақиқа дар cookie меистад.
function saveVerifier(response: Response, verifier: string) {
  response.cookie(verifierCookie, verifier, { ...cookieOptions, maxAge: 10 * 60 * 1000 })
}

function readVerifier(request: Request) {
  const cookie = (request.headers.cookie ?? '')
    .split('; ')
    .find((el) => el.startsWith(verifierCookie + '='))
  return cookie?.slice(verifierCookie.length + 1)
}

export const socialRouter = Router()

// Саҳифаи даромад мепурсад: Google ва СМС фаъол аст?
socialRouter.get('/auth/methods', (_request, response) => {
  response.json({ google: supabaseReady, sms: supabaseReady, recovery: supabaseReady })
})

socialRouter.get('/auth/google', (_request, response) => {
  if (!supabaseReady) return sendError(response, 'NOT_READY')
  const { verifier, challenge } = newVerifier()
  saveVerifier(response, verifier)
  response.redirect(googleUrl(challenge, callbackUrl('home')))
})

// Парол фаромӯш шуд: ба почта линк меравад. Ин почта ҳаст ё не, намегӯем.
socialRouter.post('/auth/recovery', async (request, response) => {
  if (!supabaseReady) return sendError(response, 'NOT_READY')
  const body = emailBody.safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))
  const { email } = body.data
  const login = 'mail:' + email
  const address = request.ip ?? ''
  if (await tooManyAttempts(login, address, 3)) return sendError(response, 'TOO_MANY_ATTEMPTS')
  await prisma.loginAttempt.create({ data: { login, address } })

  const { verifier, challenge } = newVerifier()
  saveVerifier(response, verifier)
  const user = await prisma.user.count({ where: { email, bannedAt: null } })
  if (user > 0) await sendEmailLink(email, challenge, callbackUrl('reset'))
  response.status(204).end()
})

// Аз Google ё аз линки почта ба ҳамин ҷо бармегарданд.
socialRouter.get('/auth/callback', async (request, response) => {
  const query = z
    .object({ code: z.string().max(500), next: z.enum(['home', 'reset']) })
    .safeParse(request.query)
  const verifier = readVerifier(request)
  response.clearCookie(verifierCookie, cookieOptions)
  if (!supabaseReady || !query.success || !verifier) {
    return response.redirect('/login?error=SOCIAL_FAILED')
  }
  const { code, next } = query.data
  const identity = await exchangeCode(code, verifier)
  const result = identity ? await loginWith(identity, next === 'reset') : 'SOCIAL_FAILED'
  if (typeof result === 'string') return response.redirect('/login?error=' + result)
  setSessionCookie(response, result.token, result.expiresAt)
  response.redirect(next === 'reset' ? '/reset-password' : '/')
})

socialRouter.post('/auth/sms', async (request, response) => {
  const body = z.object({ phone }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', 'phone')

  const code = await requestSms(body.data.phone, request.ip ?? '')
  if (code) return sendError(response, code)
  response.status(204).end()
})

socialRouter.post('/auth/sms/verify', async (request, response) => {
  const body = z.object({ phone, code: z.string().regex(/^\d{6}$/) }).safeParse(request.body)
  if (!body.success) return sendError(response, 'VALIDATION', getField(body.error))

  const result = await loginWithSms(body.data.phone, body.data.code, request.ip ?? '')
  if (typeof result === 'string') return sendError(response, result)
  setSessionCookie(response, result.token, result.expiresAt)
  response.json(result.user)
})
