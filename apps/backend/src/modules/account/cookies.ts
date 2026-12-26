import type { Response } from 'express'
import { sessionCookie } from '../../lib/require-user.js'

// httpOnly: JavaScript-и саҳифа cookie-ро хонда наметавонад.
export const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  path: '/',
  secure: process.env.NODE_ENV === 'production',
} as const

export function setSessionCookie(response: Response, token: string, expiresAt: Date) {
  response.cookie(sessionCookie, token, { ...cookieOptions, expires: expiresAt })
}

export function clearSessionCookie(response: Response) {
  response.clearCookie(sessionCookie, cookieOptions)
}
