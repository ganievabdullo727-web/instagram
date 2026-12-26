import type { ErrorCode } from '@instagram/shared'

// Русский текст для кода с сервера. После 015 тексты берутся из словарей RU и EN.
export const errorMessages: Record<ErrorCode, string> = {
  UNAUTHORIZED: 'Войдите в аккаунт.',
  FORBIDDEN: 'Нет доступа.',
  NOT_FOUND: 'Не найдено.',
  VALIDATION: 'Проверьте введённые данные.',
  WRONG_LOGIN: 'Неверный логин или пароль.',
  WRONG_PASSWORD: 'Текущий пароль указан неверно.',
  TOO_MANY_ATTEMPTS: 'Слишком много попыток. Повторите позже.',
  EMAIL_TAKEN: 'Этот email уже занят.',
  USERNAME_TAKEN: 'Это имя уже занято.',
  COMMENTS_DISABLED: 'Комментарии отключены.',
  CHAT_BLOCKED: 'Написать этому человеку сейчас нельзя.',
  FILE_TYPE: 'Этот файл не поддерживается.',
  FILE_TOO_LARGE: 'Файл слишком большой.',
  FILE_TOO_LONG: 'Запись слишком длинная.',
  BANNED: 'Аккаунт заблокирован администратором.',
  WRONG_CODE: 'Неверный или устаревший код.',
  SMS_FAILED: 'Не удалось отправить SMS. Проверьте номер.',
  SOCIAL_FAILED: 'Не удалось войти. Попробуйте ещё раз.',
  NOT_READY: 'Эта функция ещё не готова.',
  SERVER_ERROR: 'Что-то пошло не так. Повторите попытку.',
}
