// Рамзҳои хато барои фронт ва бекенд.
// Рамзи навро ба се ҷо мемонем: ин ҷо, apps/backend/src/lib/send-error.ts
// ва apps/frontend/src/lib/error-messages.ts.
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
  | 'SERVER_ERROR'

export type ErrorResponse = { code: ErrorCode; field?: string }
