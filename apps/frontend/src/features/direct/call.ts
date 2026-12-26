// 011 · Direct · Dev 3 · Daler
// Занг: навъҳо, микрофон ва камера, фиристодани сигнал.
import type { CallEvent, CallSignal, UserCard } from '@instagram/shared'
import { socket } from '@/features/notifications/live-events'

export const noMedia = 'Нет доступа к микрофону. На телефоне сайт нужно открыть по HTTPS.'
export const lost = 'Не удалось соединиться.'

export interface Call {
  id: string
  conversationId: string
  user: UserCard
  video: boolean
  // Звоним мы, звонят нам, соединяемся, разговор.
  status: 'CALLING' | 'RINGING' | 'CONNECTING' | 'ACTIVE'
}

export interface CallZustand {
  call: Call | null
  localStream: MediaStream | null
  remoteStream: MediaStream | null
  micOn: boolean
  cameraOn: boolean
  // Почему звонок закончился. Окно показывает и убирает это сообщение.
  notice: string
  startCall: (conversationId: string, user: UserCard, video: boolean) => Promise<void>
  acceptCall: () => Promise<void>
  endCall: () => void
  handleEvent: (event: CallEvent) => Promise<void>
  toggleMic: () => void
  toggleCamera: () => void
  clearNotice: () => void
}

// Нет камеры или она занята — говорим голосом. Нет и микрофона — звонить нельзя.
export async function getMedia(video: boolean) {
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true, video })
  } catch {
    if (!video) return null
  }
  try {
    return await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch {
    return null
  }
}

export function sendCall(call: Call, kind: CallSignal['kind'], data?: string) {
  const { id, conversationId, video } = call
  const signal: CallSignal = { callId: id, conversationId, kind, video, data }
  socket.emit('call', signal)
}
