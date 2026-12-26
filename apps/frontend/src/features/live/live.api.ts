// Эфир: дархост ва сигналҳо аз браузер.
import type { ErrorCode, Live, LiveSignal } from '@instagram/shared'
import { socket } from '@/features/notifications/live-events'
import { api, getErrorCode } from '@/lib/api'

export async function startLive(title: string): Promise<Live | ErrorCode> {
  try {
    const { data } = await api.post<Live>('/lives', { title })
    return data
  } catch (error) {
    return getErrorCode(error)
  }
}

export function sendSignal(signal: LiveSignal) {
  socket.emit('live', signal)
}
