// 012 · Хабарҳо · Dev 3 · Daler
// Ҳар вкладка як пайвасти Socket.IO дорад. Сигнал маълумот надорад, онро аз API мегирем.
import type { LiveEvent } from '@instagram/shared'
import { io } from 'socket.io-client'

export const socket = io({
  path: '/api/socket.io',
  addTrailingSlash: false,
  autoConnect: false,
  // Аввал WebSocket: сервер вкладкаи пӯшидаро дарҳол мебинад. Бо polling то 45 сония
  // «В сети» мемонд, 011-AC12. Polling танҳо эҳтиётӣ аст.
  transports: ['websocket', 'polling'],
  tryAllTransports: true,
})

// onChange-ро дар ҳар сигнал даъват мекунад, баъди пайваст шудан — бе сигнал.
// Функсияи тозакуниро барои useEffect бармегардонад.
export function listenEvents(onChange: (event?: LiveEvent) => void) {
  const handleConnect = () => onChange()
  socket.on('event', onChange)
  socket.on('connect', handleConnect)
  socket.connect()
  return () => {
    socket.off('event', onChange)
    socket.off('connect', handleConnect)
    // Экран нав шавад, React обунаро мегирад ва дарҳол навашро мемонад. Бе ин танаффус пайваст
    // ҳар бор канда мешуд ва ҳамсӯҳбат «баромад, даромад» медид.
    setTimeout(() => {
      if (!socket.hasListeners('event')) socket.disconnect()
    })
  }
}
