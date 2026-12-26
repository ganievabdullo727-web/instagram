import { beforeEach, expect, test, vi } from 'vitest'
import { listenEvents, socket } from './live-events'

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(socket, 'connect').mockReturnValue(socket)
  vi.spyOn(socket, 'disconnect').mockReturnValue(socket)
})

test('[011-AC12][012-AC7] обновление экрана не рвёт соединение, уход со страницы закрывает его', () => {
  const stopList = listenEvents(vi.fn())
  const stopChat = listenEvents(vi.fn())
  // React аввал ҳамаи обунаҳои кӯҳнаро мегирад ва дарҳол навашро мемонад.
  stopList()
  stopChat()
  const stopNext = listenEvents(vi.fn())
  vi.runAllTimers()
  expect(socket.disconnect).not.toHaveBeenCalled()

  stopNext()
  vi.runAllTimers()
  expect(socket.disconnect).toHaveBeenCalledTimes(1)
})
