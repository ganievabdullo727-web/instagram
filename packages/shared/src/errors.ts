// Общие коды ошибок. Файл меняет Dev 1 · Abdullo.
// Новый код добавьте в три места: сюда, в apps/backend/src/lib/send-error.ts
// и в apps/frontend/src/lib/error-messages.ts.
export type ErrorCode =
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'VALIDATION'
  | 'WRONG_LOGIN'
  | 'WRONG_PASSWORD'
  | 'TOO_MANY_ATTEMPTS'
  | 'EMAIL_TAKEN'
  | 'USERNAME_TAKEN'
  | 'COMMENTS_DISABLED'
  | 'CHAT_BLOCKED'
  | 'FILE_TYPE'
  | 'FILE_TOO_LARGE'
  | 'FILE_TOO_LONG'
  | 'BANNED'
  | 'WRONG_CODE'
  | 'SMS_FAILED'
  | 'SOCIAL_FAILED'
  | 'NOT_READY'
  | 'SERVER_ERROR'

export type ErrorResponse = { code: ErrorCode; field?: string }
