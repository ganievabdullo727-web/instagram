// 001 · Dev 1 · Abdullo
export type RegisterInput = {
  email: string
  username: string
  fullName: string
  password: string
}

// login — email или username.
export type LoginInput = { login: string; password: string }

export type PasswordInput = { currentPassword: string; newPassword: string }

export type CurrentUser = {
  id: string
  // null — одам бо рақами телефон даромадааст.
  email: string | null
  username: string
  fullName: string
  avatarId: string | null
  role: 'USER' | 'ADMIN'
}

// Кадом роҳи даромадан дар ин сервер фаъол аст.
export type AuthMethods = { google: boolean; sms: boolean; recovery: boolean }
