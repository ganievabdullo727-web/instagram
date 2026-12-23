import axios from 'axios'
import type { ErrorCode, ErrorResponse } from '@instagram/shared'

// Запросы из браузера. Cookie сеанса уходит сама.
export const api = axios.create({ baseURL: '/api' })

export function getErrorCode(error: unknown): ErrorCode {
  if (axios.isAxiosError<ErrorResponse>(error)) return error.response?.data?.code ?? 'SERVER_ERROR'
  return 'SERVER_ERROR'
}
