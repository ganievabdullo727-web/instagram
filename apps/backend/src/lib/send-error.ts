import type { ErrorCode, ErrorResponse } from '@instagram/shared'
import type { Response } from 'express'

const statuses: Record<ErrorCode, number> = {
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  VALIDATION: 400,
  WRONG_LOGIN: 401,
  WRONG_PASSWORD: 400,
  TOO_MANY_ATTEMPTS: 429,
  EMAIL_TAKEN: 409,
  USERNAME_TAKEN: 409,
  COMMENTS_DISABLED: 403,
  CHAT_BLOCKED: 403,
  FILE_TYPE: 415,
  FILE_TOO_LARGE: 413,
  FILE_TOO_LONG: 422,
  BANNED: 403,
  WRONG_CODE: 400,
  SMS_FAILED: 502,
  SOCIAL_FAILED: 502,
  NOT_READY: 501,
  SERVER_ERROR: 500,
}

export function sendError(response: Response, code: ErrorCode, field?: string) {
  const body: ErrorResponse = { code, field }
  response.status(statuses[code]).json(body)
}
