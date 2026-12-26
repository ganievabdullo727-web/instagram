// 001 · Аккаунт ва сеанс · Dev 1 · Abdullo
// Дархостҳо аз браузер: даромадан, регистрация, парол ва баромадан.
import type {
  CurrentUser,
  ErrorCode,
  LoginInput,
  PasswordInput,
  RegisterInput,
} from '@instagram/shared'
import { api, getErrorCode } from '@/lib/api'

export async function register(input: RegisterInput): Promise<ErrorCode | undefined> {
  try {
    await api.post('/auth/register', input)
  } catch (error) {
    return getErrorCode(error)
  }
}

export async function login(input: LoginInput): Promise<CurrentUser | ErrorCode> {
  try {
    const { data } = await api.post<CurrentUser>('/auth/login', input)
    return data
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

export async function deleteAccount(password: string): Promise<ErrorCode | undefined> {
  try {
    await api.delete('/me', { data: { password } })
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
