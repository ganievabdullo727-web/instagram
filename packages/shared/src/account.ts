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
  email: string
  username: string
  fullName: string
  avatarId: string | null
  role: 'USER' | 'ADMIN'
}
