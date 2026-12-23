import type { NextFunction, Request, Response } from 'express'
import { findUserId } from '../modules/account/account.service.js'
import { sendError } from './send-error.js'

export const sessionCookie = 'session'

export function getSessionToken(cookies = '') {
  const cookie = cookies.split('; ').find((el) => el.startsWith(`${sessionCookie}=`))
  return cookie?.slice(sessionCookie.length + 1)
}

// Стоит перед всеми закрытыми маршрутами. Без сеанса дальше никто не проходит.
export async function requireUser(request: Request, response: Response, next: NextFunction) {
  const token = getSessionToken(request.headers.cookie)
  if (!token) return sendError(response, 'UNAUTHORIZED')

  const userId = await findUserId(token)
  if (!userId) return sendError(response, 'UNAUTHORIZED')

  response.locals.userId = userId
  next()
}

export function getUserId(response: Response): string {
  return response.locals.userId
}
