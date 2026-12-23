import type {
  CurrentUser,
  ErrorCode,
  LoginInput,
  PasswordInput,
  RegisterInput,
} from '@instagram/shared'
import { notReady } from '../../lib/not-ready.js'

// 001 · Аккаунт и сеанс · Dev 1 · Abdullo
// Пишите тело функций вместо notReady. Имена, аргументы и ответ уже связаны с router и фронтендом.
// Порядок работы и общие функции: docs/backend.md
// Начните с этого файла: пока нет findUserId, закрытые маршруты никого не пропускают.

export type NewSession = { token: string; expiresAt: Date; user: CurrentUser }

// Вызывают requireUser и Socket.IO · 001-AC7, 001-AC10
// Найти сеанс по хешу токена. Нет сеанса или истёк срок — null.
export async function findUserId(token: string): Promise<string | null> {
  return notReady('001 findUserId', { token })
}

// POST /api/auth/register · 001-AC1, 001-AC2, 001-AC3, 001-AC11, 001-AC12
// Занято — EMAIL_TAKEN или USERNAME_TAKEN, в том числе при двух одновременных запросах.
// Пароль хешировать готовой библиотекой. Токен — 32 случайных байта, в базу писать его хеш.
export async function register(input: RegisterInput): Promise<NewSession | ErrorCode> {
  return notReady('001 register', { input })
}

// POST /api/auth/login · 001-AC4, 001-AC5, 001-AC12, 001-AC13
// login — email или username. Любая ошибка — WRONG_LOGIN без уточнения.
// После 10 ошибок за 15 минут для пары логин и адрес — TOO_MANY_ATTEMPTS.
export async function login(input: LoginInput, address: string): Promise<NewSession | ErrorCode> {
  return notReady('001 login', { input, address })
}

// GET /api/auth/me · 001-AC4
export async function getCurrentUser(userId: string): Promise<CurrentUser | ErrorCode> {
  return notReady('001 getCurrentUser', { userId })
}

// POST /api/auth/logout · 001-AC10
// Удалить только этот сеанс. Вместе с 012 отключить его события.
export async function logout(token: string): Promise<void> {
  return notReady('001 logout', { token })
}

// PATCH /api/auth/password · 001-AC8, 001-AC9
// Текущий пароль не подошёл — WRONG_PASSWORD, старый пароль остаётся.
export async function changePassword(
  userId: string,
  input: PasswordInput,
): Promise<ErrorCode | undefined> {
  return notReady('001 changePassword', { userId, input })
}
