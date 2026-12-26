// 001 · Аккаунт и сеанс · Dev 1 · Abdullo
// Запросы из браузера: формы входа, регистрации, пароля и кнопка выхода.
import type { ErrorCode, LoginInput, PasswordInput, RegisterInput } from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function register(input: RegisterInput): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/register', input)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function login(input: LoginInput): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/login', input)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function logout(): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/logout')
  } catch (error) {
    return getErrorCode(error)
  }
}

// Пароли нав баъди линки почта.
export async function resetPassword(newPassword: string): Promise<ErrorCode | undefined> {
  try {
    await api.put('/auth/password', { newPassword })
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function requestRecovery(email: string): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/recovery', { email })
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function requestSms(phone: string): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/sms', { phone })
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function verifySms(phone: string, code: string): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/sms/verify', { phone, code })
  } catch (error) {
    // Рамз 6 рақам нест — барои одам ин ҳам «рамзи нодуруст» аст.
    const result = getErrorCode(error)
    return result === 'VALIDATION' ? 'WRONG_CODE' : result
  }
}

// Сервер паролро месанҷад, парол набошад — номро.
export async function deleteAccount(value: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete('/me', { data: { password: value, username: value.slice(0, 30) } })
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function changePassword(input: PasswordInput): Promise<ErrorCode | undefined> {
  try {
    await api.patch('/auth/password', input)
  } catch (error) {
    return getErrorCode(error)
  }
}
