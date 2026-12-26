import { z } from 'zod'

// Пароли нав ва такрораш: барои ивази парол ва барои барқарор кардан.
export const newPasswordFields = {
  newPassword: z.string().min(8, 'Минимум 8 символов.').max(200, 'Не больше 200 символов.'),
  confirmPassword: z.string().min(1, 'Повторите новый пароль.'),
}

export const samePassword = (data: { newPassword: string; confirmPassword: string }) =>
  data.newPassword === data.confirmPassword

export const samePasswordError = { path: ['confirmPassword'], message: 'Пароли не совпадают.' }
