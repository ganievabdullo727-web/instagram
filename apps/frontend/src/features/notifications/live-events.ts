// 012 · Уведомления · Dev 3 · Daler
// Одно соединение Socket.IO на вкладку. Сигнал не несёт данных: их всегда берём через API.
import type { LiveEvent } from '@instagram/shared'
import { io } from 'socket.io-client'

export const socket = io({
  path: '/api/socket.io',
  addTrailingSlash: false,
  autoConnect: false,
  // Сначала WebSocket: закрытую вкладку сервер видит сразу. При опросе он ждал бы до 45 секунд,
  // и собеседник всё это время видел бы «В сети», 011-AC12. Опрос остаётся запасным.
  transports: ['websocket', 'polling'],
  tryAllTransports: true,
})

// Вызывает onChange на каждый сигнал, а после подключения или разрыва связи — без сигнала.
// Возвращает функцию отписки для useEffect.
export function listenEvents(onChange: (event?: LiveEvent) => void) {
  const handleConnect = () => onChange()
  socket.on('event', onChange)
  socket.on('connect', handleConnect)
  socket.connect()
  return () => {
    socket.off('event', onChange)
    socket.off('connect', handleConnect)
    // При обновлении экрана React снимает подписки и сразу ставит новые. Без паузы соединение
    // рвалось бы каждый раз, а собеседник видел бы выход и вход.
    setTimeout(() => {
      if (!socket.hasListeners('event')) socket.disconnect()
    })
  }
}
