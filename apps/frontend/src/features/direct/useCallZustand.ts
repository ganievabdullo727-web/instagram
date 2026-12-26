// 011 · Direct · Dev 3 · Daler
// Звонок один на всю вкладку, поэтому он хранится в Zustand: начать его можно из чата, а окно видно
// на любой странице. Голос и видео идут напрямую между браузерами через WebRTC.
import type { CallEvent, CallSignal, UserCard } from '@instagram/shared'
import { create } from 'zustand'
import { socket } from '@/features/notifications/live-events'

export interface Call {
  id: string
  conversationId: string
  user: UserCard
  video: boolean
  // Звоним мы, звонят нам, соединяемся, разговор.
  status: 'CALLING' | 'RINGING' | 'CONNECTING' | 'ACTIVE'
}

interface CallZustand {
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

const ringTime = 35_000
const connectTime = 20_000
const gatherTime = 2_000
const noMedia = 'Нет доступа к микрофону. На телефоне сайт нужно открыть по HTTPS.'
const lost = 'Не удалось соединиться.'

let connection: RTCPeerConnection | null = null
let timer: ReturnType<typeof setTimeout> | undefined

// Нет камеры или она занята — говорим голосом. Нет и микрофона — звонить нельзя.
async function getMedia(video: boolean) {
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

function stopStream(stream: MediaStream | null) {
  for (const el of stream?.getTracks() ?? []) el.stop()
}

function send(call: Call, kind: CallSignal['kind'], data?: string) {
  const { id, conversationId, video } = call
  const signal: CallSignal = { callId: id, conversationId, kind, video, data }
  socket.emit('call', signal)
}

// Описание отправляем вместе с адресами, поэтому сначала ждём, пока браузер их соберёт.
async function getDescription(peer: RTCPeerConnection) {
  if (peer.iceGatheringState !== 'complete') {
    await new Promise<void>((resolve) => {
      const wait = setTimeout(resolve, gatherTime)
      peer.onicegatheringstatechange = () => {
        if (peer.iceGatheringState !== 'complete') return
        clearTimeout(wait)
        resolve()
      }
    })
  }
  return JSON.stringify(peer.localDescription)
}

const empty = { call: null, localStream: null, remoteStream: null, micOn: true, cameraOn: true }

export const useCallZustand = create<CallZustand>((set, get) => {
  // Освобождает камеру, микрофон и соединение.
  const finish = (notice = '') => {
    clearTimeout(timer)
    stopStream(get().localStream)
    connection?.close()
    connection = null
    set({ ...empty, notice })
  }

  const isCurrent = (call: Call) => get().call?.id === call.id

  const connect = (call: Call) => {
    // STUN сообщает браузеру его внешний адрес, иначе звонок соединяется только внутри одной сети.
    // shortcut: без TURN, добавить, если сети обоих запрещают прямое соединение.
    const peer = new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] })
    connection = peer
    peer.ontrack = ({ streams }) => set({ remoteStream: streams[0] })
    peer.onconnectionstatechange = () => {
      if (connection !== peer) return
      if (peer.connectionState === 'connected') {
        clearTimeout(timer)
        set({ call: { ...call, status: 'ACTIVE' } })
      }
      if (peer.connectionState === 'failed') {
        send(call, 'END')
        finish('Связь прервалась.')
      }
    }
    return peer
  }

  const addTracks = (peer: RTCPeerConnection) => {
    const stream = get().localStream
    for (const el of stream?.getTracks() ?? []) if (stream) peer.addTrack(el, stream)
  }

  // Мы позвонили, собеседник ответил: предлагаем соединение.
  const sendOffer = async (call: Call) => {
    const peer = connect(call)
    addTracks(peer)
    // Своей камеры нет, но собеседника всё равно хотим видеть.
    const hasCamera = (get().localStream?.getVideoTracks().length ?? 0) > 0
    if (call.video && !hasCamera) peer.addTransceiver('video', { direction: 'recvonly' })
    await peer.setLocalDescription(await peer.createOffer())
    const data = await getDescription(peer)
    if (connection === peer) send(call, 'OFFER', data)
  }

  const sendAnswer = async (call: Call, data: string) => {
    const peer = connect(call)
    await peer.setRemoteDescription(JSON.parse(data))
    addTracks(peer)
    await peer.setLocalDescription(await peer.createAnswer())
    const answer = await getDescription(peer)
    if (connection === peer) send(call, 'ANSWER', answer)
  }

  const waitConnection = (call: Call) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      send(call, 'END')
      finish(lost)
    }, connectTime)
  }

  return {
    ...empty,
    notice: '',

    startCall: async (conversationId, user, video) => {
      if (get().call) return
      // Без HTTPS браузер не даёт микрофон.
      if (!navigator.mediaDevices) return set({ notice: noMedia })
      const id = crypto.randomUUID()
      const call: Call = { id, conversationId, user, video, status: 'CALLING' }
      set({ call, notice: '' })
      const localStream = await getMedia(video)
      // Пока браузер спрашивал разрешение, звонок могли отменить.
      if (!isCurrent(call)) return stopStream(localStream)
      if (!localStream) return finish(noMedia)
      set({ localStream })
      send(call, 'RING')
      timer = setTimeout(() => {
        send(call, 'END')
        finish('Собеседник не отвечает.')
      }, ringTime)
    },

    acceptCall: async () => {
      const ringing = get().call
      if (ringing?.status !== 'RINGING') return
      const call: Call = { ...ringing, status: 'CONNECTING' }
      clearTimeout(timer)
      set({ call })
      const localStream = navigator.mediaDevices ? await getMedia(call.video) : null
      if (!isCurrent(call)) return stopStream(localStream)
      if (!localStream) {
        send(call, 'DECLINE')
        return finish(noMedia)
      }
      set({ localStream })
      send(call, 'ACCEPT')
      waitConnection(call)
    },

    endCall: () => {
      const { call } = get()
      if (!call) return
      send(call, call.status === 'RINGING' ? 'DECLINE' : 'END')
      finish()
    },

    handleEvent: async (event) => {
      const { call } = get()
      const { callId: id, conversationId, user, video, kind, data } = event
      if (kind === 'RING') {
        const next: Call = { id, conversationId, user, video, status: 'RINGING' }
        if (call) return send(next, 'BUSY')
        set({ call: next, notice: '' })
        timer = setTimeout(() => finish('Пропущенный звонок.'), ringTime)
        return
      }
      if (!call || call.id !== id || call.conversationId !== conversationId) return
      if (kind === 'TAKEN') {
        if (call.status === 'RINGING') finish()
        return
      }
      if (kind === 'END') return finish('Звонок завершён.')
      if (kind === 'DECLINE') return finish('Собеседник отклонил звонок.')
      if (kind === 'UNAVAILABLE') return finish('Собеседник сейчас не в сети.')
      if (kind === 'BUSY') {
        // У собеседника могла звонить ещё одна вкладка.
        send(call, 'END')
        return finish('Собеседник уже разговаривает.')
      }
      try {
        if (kind === 'ACCEPT' && call.status === 'CALLING') {
          const next: Call = { ...call, status: 'CONNECTING' }
          set({ call: next })
          waitConnection(next)
          await sendOffer(next)
        }
        if (kind === 'OFFER' && data && !connection) await sendAnswer(call, data)
        if (kind === 'ANSWER' && data) await connection?.setRemoteDescription(JSON.parse(data))
      } catch {
        if (!isCurrent(call)) return
        send(call, 'END')
        finish(lost)
      }
    },

    toggleMic: () => {
      const micOn = !get().micOn
      for (const el of get().localStream?.getAudioTracks() ?? []) el.enabled = micOn
      set({ micOn })
    },

    toggleCamera: () => {
      const cameraOn = !get().cameraOn
      for (const el of get().localStream?.getVideoTracks() ?? []) el.enabled = cameraOn
      set({ cameraOn })
    },

    clearNotice: () => set({ notice: '' }),
  }
})
