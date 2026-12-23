// Заглушка: функция ещё не написана. Сервер отвечает 501 и кодом NOT_READY.
// Написали логику — удалите вызов notReady. Второй аргумент только показывает, что пришло.
export function notReady(name: string, input: object): never {
  throw new Error(`NOT_READY ${name} (${Object.keys(input).join(', ')})`)
}

export function isNotReady(error: unknown) {
  return error instanceof Error && error.message.startsWith('NOT_READY')
}
